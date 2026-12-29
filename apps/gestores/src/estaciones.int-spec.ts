import 'dotenv/config';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Client } from 'pg';
import request from 'supertest';
import { AppModule } from './app.module';
import { Correo } from './domain/correo';
import { EventosEstacionPort } from './domain/eventos-estacion.port';

const ESQUEMA = 'pruebas_estaciones';
const password = 'Clave-segura-2026';
const estacion = {
  nombre: 'Plaza Circular',
  direccion: 'Plaza Circular, Murcia',
  latitud: 37.9922,
  longitud: -1.1307,
  capacidad: 10,
};

async function ejecutarSql(sql: string) {
  const cliente = new Client({
    host: process.env.POSTGRES_HOST ?? '127.0.0.1',
    port: Number(process.env.POSTGRES_PORT ?? 5433),
    database: process.env.POSTGRES_DB,
    user: process.env.POSTGRES_USER,
    password: process.env.POSTGRES_PASSWORD,
  });
  await cliente.connect();
  try {
    await cliente.query(sql);
  } finally {
    await cliente.end();
  }
}

describe('Estaciones con PostgreSQL', () => {
  let app: INestApplication;
  const enviarInvitacion = jest.fn();
  const api = () => request(app.getHttpServer());

  beforeAll(async () => {
    process.env.POSTGRES_SCHEMA = ESQUEMA;
    await ejecutarSql(`DROP SCHEMA IF EXISTS ${ESQUEMA} CASCADE; CREATE SCHEMA ${ESQUEMA}`);
    const modulo = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(Correo)
      .useValue({ enviarInvitacion })
      .overrideProvider(EventosEstacionPort)
      .useValue({
        publicarRegistro: jest.fn().mockResolvedValue(undefined),
      })
      .compile();
    app = await modulo.createNestApplication().init();
  });

  afterAll(async () => {
    await app?.close();
    await ejecutarSql(`DROP SCHEMA IF EXISTS ${ESQUEMA} CASCADE`);
  });

  // Da de alta un gestor, le crea la contraseña y devuelve su cookie de sesión.
  async function gestorConSesion(numero: number, email: string, nif: string) {
    await api()
      .post('/gestores')
      .send({ nombre: `Gestor ${numero}`, nif, email })
      .expect(201);
    const token = enviarInvitacion.mock.calls[numero - 1][2].split('#')[1];
    await api().post('/gestores/password').send({ token, password }).expect(204);
    const acceso = await api().post('/sesion').send({ email, password }).expect(200);
    return acceso.headers['set-cookie'][0] as string;
  }

  it('registra, lista, valida y aísla las estaciones de cada gestor', async () => {
    await api()
      .put('/planes/basico')
      .send({ maxEstaciones: 10, maxBicicletas: 100, maxAnclajesPorEstacion: 10 })
      .expect(200);
    const sesion1 = await gestorConSesion(1, 'uno@murcia.es', 'P3003000C');
    const sesion2 = await gestorConSesion(2, 'dos@cartagena.es', 'P3003500H');

    await api().post('/estaciones').send(estacion).expect(401);
    await api().post('/estaciones').set('Cookie', sesion1).send(estacion).expect(201);
    await api().post('/estaciones').set('Cookie', sesion1).send(estacion).expect(409);
    await api()
      .post('/estaciones')
      .set('Cookie', sesion1)
      .send({ ...estacion, nombre: 'Grande', capacidad: 11 })
      .expect(400);
    await api().post('/estaciones').set('Cookie', sesion2).send(estacion).expect(201);

    const propias = await api().get('/estaciones').set('Cookie', sesion1).expect(200);
    expect(propias.body).toHaveLength(1);
    expect(propias.body[0]).toMatchObject({ nombre: 'Plaza Circular', capacidad: 10 });
  });
});

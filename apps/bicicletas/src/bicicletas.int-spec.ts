import 'dotenv/config';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { MongoClient } from 'mongodb';
import { Client } from 'pg';
import request from 'supertest';
import { AppModule as BicicletasAppModule } from './app.module';
import { AppModule as GestoresAppModule } from '../../gestores/src/app.module';
import { Correo } from '../../gestores/src/domain/correo';
import { uriMongo } from './infrastructure/conexion.mongo';

const ESQUEMA = 'pruebas_bicicletas';
const BD_MONGO = 'pruebas_bicicletas';
const password = 'Clave-segura-2026';
const bicicleta = { codigo: 'bici-001', modelo: 'Urbana 7V', fechaAlta: '2026-12-01' };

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

async function borrarBaseMongo() {
  const cliente = new MongoClient(uriMongo());
  try {
    await cliente.db(BD_MONGO).dropDatabase();
  } finally {
    await cliente.close();
  }
}

describe('Bicicletas con MongoDB', () => {
  let app: INestApplication;
  let appBicicletas: INestApplication;

  const urlAnterior = process.env.BICICLETAS_URL;
  const enviarInvitacion = jest.fn();
  const api = () => request(app.getHttpServer());

  beforeAll(async () => {
    process.env.POSTGRES_SCHEMA = ESQUEMA;
    process.env.MONGO_DB = BD_MONGO;

    await ejecutarSql(`DROP SCHEMA IF EXISTS ${ESQUEMA} CASCADE; CREATE SCHEMA ${ESQUEMA}`);

    await borrarBaseMongo();

    // Arrancar bicicletas.
    const moduloBicicletas = await Test.createTestingModule({
      imports: [BicicletasAppModule],
    }).compile();

    appBicicletas = moduloBicicletas.createNestApplication();

    await appBicicletas.listen(0, '127.0.0.1');

    process.env.BICICLETAS_URL = await appBicicletas.getUrl();

    // Arrancar gestores.
    const modulo = await Test.createTestingModule({
      imports: [GestoresAppModule],
    })
      .overrideProvider(Correo)
      .useValue({ enviarInvitacion })
      .compile();

    app = await modulo.createNestApplication().init();
  });

  afterAll(async () => {
    await app?.close();
    await appBicicletas?.close();

    await ejecutarSql(`DROP SCHEMA IF EXISTS ${ESQUEMA} CASCADE`);
    await borrarBaseMongo();

    if (urlAnterior === undefined) {
      delete process.env.BICICLETAS_URL;
    } else {
      process.env.BICICLETAS_URL = urlAnterior;
    }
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

  it('registra, evita duplicados y aísla las bicicletas de cada gestor', async () => {
    await api()
      .put('/planes/basico')
      .send({ maxEstaciones: 10, maxBicicletas: 100, maxAnclajesPorEstacion: 10 })
      .expect(200);
    const sesion1 = await gestorConSesion(1, 'uno@murcia.es', 'P3003000C');
    const sesion2 = await gestorConSesion(2, 'dos@cartagena.es', 'P3003500H');

    await api().post('/bicicletas').send(bicicleta).expect(401);
    const alta = await api().post('/bicicletas').set('Cookie', sesion1).send(bicicleta).expect(201);
    expect(alta.body).toMatchObject({ codigo: 'BICI-001', estado: 'DISPONIBLE' });

    await api().post('/bicicletas').set('Cookie', sesion1).send(bicicleta).expect(409);
    await api()
      .post('/bicicletas')
      .set('Cookie', sesion1)
      .send({ ...bicicleta, codigo: 'otra', fechaAlta: '2999-01-01' })
      .expect(400);
    await api().post('/bicicletas').set('Cookie', sesion2).send(bicicleta).expect(201);

    const propias = await api().get('/bicicletas').set('Cookie', sesion1).expect(200);
    expect(propias.body).toHaveLength(1);
    expect(propias.body[0].historial).toHaveLength(1);
    expect(propias.body[0].historial[0]).toMatchObject({ tipo: 'ALTA', estado: 'DISPONIBLE' });
  });

  it('acepta dos altas a la vez del mismo código y solo guarda una', async () => {
    const sesion = (
      await api().post('/sesion').send({ email: 'uno@murcia.es', password }).expect(200)
    ).headers['set-cookie'][0] as string;
    const datos = { ...bicicleta, codigo: 'CARRERA-1' };

    const respuestas = await Promise.all([
      api().post('/bicicletas').set('Cookie', sesion).send(datos),
      api().post('/bicicletas').set('Cookie', sesion).send(datos),
    ]);

    expect(respuestas.map((r) => r.status).sort()).toEqual([201, 409]);
  });
});

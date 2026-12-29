import 'dotenv/config';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Client } from 'pg';
import request from 'supertest';
import { AppModule } from '../app.module';
import { Correo } from '../gestores/domain/ports/correo';

const ESQUEMA = 'pruebas_sesion';
const email = 'bicis@murcia.es';
const password = 'Clave-segura-2026';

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

describe('Inicio de sesión con PostgreSQL', () => {
  let app: INestApplication;
  const enviarInvitacion = jest.fn();

  beforeAll(async () => {
    process.env.POSTGRES_SCHEMA = ESQUEMA;
    await ejecutarSql(`DROP SCHEMA IF EXISTS ${ESQUEMA} CASCADE; CREATE SCHEMA ${ESQUEMA}`);
    const modulo = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(Correo)
      .useValue({ enviarInvitacion })
      .compile();
    app = await modulo.createNestApplication().init();
  });

  afterAll(async () => {
    await app?.close();
    await ejecutarSql(`DROP SCHEMA IF EXISTS ${ESQUEMA} CASCADE`);
  });

  it('alta, creación de la contraseña e inicio de sesión', async () => {
    const api = () => request(app.getHttpServer());
    await api()
      .put('/planes/basico')
      .send({ maxEstaciones: 10, maxBicicletas: 100, maxAnclajesPorEstacion: 10 })
      .expect(200);
    await api()
      .post('/gestores')
      .send({ nombre: 'Ayuntamiento de Murcia', nif: 'P3003000C', email })
      .expect(201);

    // Sin contraseña creada todavía no se puede entrar.
    await api().post('/sesion').send({ email, password }).expect(401);

    const token = enviarInvitacion.mock.calls[0][2].split('#')[1];
    await api().post('/gestores/password').send({ token, password }).expect(204);
    const acceso = await api().post('/sesion').send({ email, password }).expect(200);

    const perfil = await api()
      .get('/sesion')
      .set('Cookie', acceso.headers['set-cookie'][0])
      .expect(200);
    expect(perfil.body.email).toBe(email);
  });
});

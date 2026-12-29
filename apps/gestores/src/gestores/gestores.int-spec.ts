import 'dotenv/config';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Client } from 'pg';
import request from 'supertest';
import { AppModule } from '../app.module';
import { Correo } from './domain/ports/correo';

const ESQUEMA = 'pruebas_gestores';
const alta = {
  nombre: 'Ayuntamiento de Murcia',
  nif: 'P3003000C',
  email: 'bicis@murcia.es',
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
    return await cliente.query(sql);
  } finally {
    await cliente.end();
  }
}

describe('Alta de gestores con PostgreSQL', () => {
  let app: INestApplication;
  const enviarInvitacion = jest.fn();

  beforeAll(async () => {
    process.env.POSTGRES_SCHEMA = ESQUEMA;
    await ejecutarSql(`DROP SCHEMA IF EXISTS ${ESQUEMA} CASCADE; CREATE SCHEMA ${ESQUEMA}`);
    // El correo se sustituye para no depender de un servidor SMTP.
    const modulo = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(Correo)
      .useValue({ enviarInvitacion })
      .compile();
    app = await modulo.createNestApplication().init();
    await request(app.getHttpServer())
      .put('/planes/basico')
      .send({ maxEstaciones: 10, maxBicicletas: 100, maxAnclajesPorEstacion: 10 })
      .expect(200);
  });

  afterAll(async () => {
    await app?.close();
    await ejecutarSql(`DROP SCHEMA IF EXISTS ${ESQUEMA} CASCADE`);
  });

  it('rechaza el duplicado y guarda la contraseña cifrada con un enlace de un solo uso', async () => {
    const api = () => request(app.getHttpServer());
    await api().post('/gestores').send(alta).expect(201);
    await api().post('/gestores').send(alta).expect(409);

    const token = enviarInvitacion.mock.calls[0][2].split('#')[1];
    const datos = { token, password: 'Clave-segura-2026' };
    await api().post('/gestores/password').send(datos).expect(204);
    await api().post('/gestores/password').send(datos).expect(400);

    const { rows } = await ejecutarSql(`SELECT "passwordHash" FROM ${ESQUEMA}.gestores`);
    expect(rows).toHaveLength(1);
    expect(rows[0].passwordHash).toMatch(/^\$2[aby]\$10\$/);
  });
});

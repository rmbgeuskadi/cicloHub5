import 'dotenv/config';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Client } from 'pg';
import request from 'supertest';
import { AppModule } from '../app.module';

// Se usa un esquema aparte para no tocar los datos de desarrollo.
const ESQUEMA = 'pruebas_integracion';
const limites = { maxEstaciones: 10, maxBicicletas: 100, maxAnclajesPorEstacion: 10 };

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

async function arrancar(): Promise<INestApplication> {
  const modulo = await Test.createTestingModule({ imports: [AppModule] }).compile();
  return modulo.createNestApplication().init();
}

describe('Plan Básico con PostgreSQL', () => {
  let app: INestApplication;

  beforeAll(async () => {
    process.env.POSTGRES_SCHEMA = ESQUEMA;
    await ejecutarSql(`DROP SCHEMA IF EXISTS ${ESQUEMA} CASCADE; CREATE SCHEMA ${ESQUEMA}`);
    app = await arrancar();
  });

  afterAll(async () => {
    await app?.close();
    await ejecutarSql(`DROP SCHEMA IF EXISTS ${ESQUEMA} CASCADE`);
  });

  it('conserva el plan después de reiniciar el servicio', async () => {
    await request(app.getHttpServer()).put('/planes/basico').send(limites).expect(200);

    await app.close();
    app = await arrancar();

    const respuesta = await request(app.getHttpServer()).get('/planes/basico').expect(200);
    expect(respuesta.body).toEqual({ id: 'BASICO', ...limites });
  });

  it('la base de datos rechaza un límite negativo', async () => {
    await expect(ejecutarSql(`UPDATE ${ESQUEMA}.planes SET "maxEstaciones" = -1`)).rejects.toThrow(
      /check constraint/,
    );
  });
});

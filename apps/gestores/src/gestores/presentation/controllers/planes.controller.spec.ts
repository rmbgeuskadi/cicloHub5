import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { PlanesService } from '../../application/services/planes.service';
import { Plan } from '../../domain/entities/plan';
import { PlanRepository } from '../../domain/repositories/plan.repository';
import { PlanesController } from './planes.controller';

class PlanRepositoryEnMemoria extends PlanRepository {
  private plan: Plan | null = null;

  async guardar(plan: Plan) {
    this.plan = plan;
  }

  async buscarBasico() {
    return this.plan;
  }
}

const limites = { maxEstaciones: 10, maxBicicletas: 100, maxAnclajesPorEstacion: 10 };

describe('API /planes/basico', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const modulo = await Test.createTestingModule({
      controllers: [PlanesController],
      providers: [PlanesService, { provide: PlanRepository, useClass: PlanRepositoryEnMemoria }],
    }).compile();
    app = modulo.createNestApplication();
    await app.init();
  });

  afterEach(() => app.close());

  it('responde 404 si el plan no está definido', async () => {
    await request(app.getHttpServer()).get('/planes/basico').expect(404);
  });

  it('guarda el plan y permite consultarlo', async () => {
    await request(app.getHttpServer()).put('/planes/basico').send(limites).expect(200);

    const respuesta = await request(app.getHttpServer()).get('/planes/basico').expect(200);
    expect(respuesta.body).toEqual({ id: 'BASICO', ...limites });
  });

  it('responde 400 con valores no válidos y no guarda nada', async () => {
    await request(app.getHttpServer())
      .put('/planes/basico')
      .send({ ...limites, maxEstaciones: -1 })
      .expect(400);

    await request(app.getHttpServer()).get('/planes/basico').expect(404);
  });
});

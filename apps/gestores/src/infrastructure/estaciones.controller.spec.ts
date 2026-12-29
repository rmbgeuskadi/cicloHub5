import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Tokens, TokensJwt, SesionGuard } from '@app/comun';
import request from 'supertest';
import { EstacionesService } from '../application/estaciones.service';
import { Estacion } from '../domain/estacion';
import { EstacionRepository } from '../domain/estacion.repository';
import { Plan } from '../domain/plan';
import { PlanRepository } from '../domain/plan.repository';
import { EstacionesController } from './estaciones.controller';
import { EventosEstacionPort } from '../domain/eventos-estacion.port';
import { OcupacionEstacionRepository } from '../domain/ocupacion-estacion.repository';

class EstacionesEnMemoria extends EstacionRepository {
  readonly guardadas: Estacion[] = [];

  async crear(estacion: Estacion) {
    const repetida = this.guardadas.some(
      (e) => e.gestorId === estacion.gestorId && e.nombre === estacion.nombre,
    );
    if (!repetida) this.guardadas.push(estacion);
    return !repetida;
  }

  async listarDe(gestorId: string) {
    return this.guardadas.filter((e) => e.gestorId === gestorId);
  }

  async listarTodas(): Promise<Estacion[]> {
    return [...this.guardadas];
  }
}

class PlanEnMemoria extends PlanRepository {
  plan: Plan | null = Plan.definirBasico({
    maxEstaciones: 10,
    maxBicicletas: 100,
    maxAnclajesPorEstacion: 10,
  }).value as Plan;

  async guardar() {}

  async buscarBasico() {
    return this.plan;
  }
}

const estacion = {
  nombre: 'Plaza Circular',
  direccion: 'Plaza Circular, Murcia',
  latitud: 37.9922,
  longitud: -1.1307,
  capacidad: 10,
};

describe('API /estaciones', () => {
  let app: INestApplication;
  let repositorio: EstacionesEnMemoria;
  let planes: PlanEnMemoria;
  const cookies: Record<string, string> = {};
  const publicarRegistro = jest.fn().mockResolvedValue(undefined);
  const contarOcupados = jest.fn().mockResolvedValue(0);

  beforeAll(() => {
    process.env.JWT_SECRET = 'secreto-solo-para-pruebas-de-32-caracteres';
  });

  beforeEach(async () => {
    publicarRegistro.mockClear();
    contarOcupados.mockReset().mockResolvedValue(0);
    repositorio = new EstacionesEnMemoria();
    planes = new PlanEnMemoria();
    const modulo = await Test.createTestingModule({
      controllers: [EstacionesController],
      providers: [
        EstacionesService,
        SesionGuard,
        { provide: Tokens, useClass: TokensJwt },
        { provide: EstacionRepository, useValue: repositorio },
        { provide: PlanRepository, useValue: planes },
        {
          provide: EventosEstacionPort,
          useValue: { publicarRegistro },
        },
        {
          provide: OcupacionEstacionRepository,
          useValue: { contarOcupados },
        },
      ],
    }).compile();
    app = modulo.createNestApplication();
    await app.init();
    // Las sesiones se preparan aquí para poder encadenar .expect() en las peticiones.
    for (const id of ['g1', 'g2']) {
      cookies[id] = `sesion=${await modulo.get<Tokens>(Tokens).emitir(id)}`;
    }
  });

  afterEach(() => app.close());

  const registrar = (gestorId: string, datos: object) =>
    request(app.getHttpServer()).post('/estaciones').set('Cookie', cookies[gestorId]).send(datos);

  it('registra la estación a nombre del gestor de la sesión', async () => {
    const respuesta = await registrar('g1', estacion).expect(201);

    expect(respuesta.body).toMatchObject({
      ...estacion,
      gestorId: 'g1',
    });

    expect(respuesta.body.id).toBeDefined();

    expect(publicarRegistro).toHaveBeenCalledTimes(1);

    expect(publicarRegistro).toHaveBeenCalledWith(respuesta.body);
  });

  it('ignora un gestorId enviado en el cuerpo', async () => {
    const respuesta = await registrar('g1', { ...estacion, gestorId: 'g2' }).expect(201);

    expect(respuesta.body.gestorId).toBe('g1');
  });

  it.each([
    ['latitud fuera de rango', { latitud: 91 }],
    ['longitud fuera de rango', { longitud: 181 }],
    ['capacidad cero', { capacidad: 0 }],
    ['capacidad mayor que la del plan', { capacidad: 11 }],
    ['sin dirección', { direccion: '' }],
  ])('responde 400: %s', async (_caso, cambio) => {
    await registrar('g1', { ...estacion, ...cambio }).expect(400);

    expect(repositorio.guardadas).toHaveLength(0);
    expect(publicarRegistro).not.toHaveBeenCalled();
  });

  it('responde 409 si el gestor repite el nombre, pero otro gestor puede usarlo', async () => {
    await registrar('g1', estacion).expect(201);

    await registrar('g1', estacion).expect(409);
    await registrar('g2', estacion).expect(201);
    expect(publicarRegistro).toHaveBeenCalledTimes(2);
  });

  it('responde 404 si el plan no está definido', async () => {
    planes.plan = null;

    await registrar('g1', estacion).expect(404);
    expect(publicarRegistro).not.toHaveBeenCalled();
  });

  it('cada gestor lista solo sus estaciones', async () => {
    await registrar('g1', estacion).expect(201);
    await registrar('g2', { ...estacion, nombre: 'Otra' }).expect(201);

    const respuesta = await request(app.getHttpServer())
      .get('/estaciones')
      .set('Cookie', cookies.g1)
      .expect(200);

    expect(respuesta.body.map((e: Estacion) => e.nombre)).toEqual(['Plaza Circular']);
  });

  it.each(['', 'sesion=inventado'])('responde 401 sin una sesión válida (%s)', async (cookie) => {
    await request(app.getHttpServer())
      .post('/estaciones')
      .set('Cookie', cookie)
      .send(estacion)
      .expect(401);
    await request(app.getHttpServer()).get('/estaciones').set('Cookie', cookie).expect(401);
  });

  describe('Ocupación de estaciones', () => {
    it.each([
      { ocupados: 0, libres: 10 },
      { ocupados: 4, libres: 6 },
      { ocupados: 9, libres: 1 },
      { ocupados: 10, libres: 0 },
    ])('devuelve $ocupados anclajes ocupados y $libres libres', async ({ ocupados, libres }) => {
      const registrada = await registrar('g1', estacion).expect(201);

      contarOcupados.mockResolvedValue(ocupados);

      const respuesta = await request(app.getHttpServer())
        .get('/estaciones')
        .set('Cookie', cookies.g1)
        .expect(200);

      expect(respuesta.body).toHaveLength(1);

      expect(respuesta.body[0]).toMatchObject({
        id: registrada.body.id,
        capacidad: 10,
        anclajesOcupados: ocupados,
        anclajesLibres: libres,
      });

      expect(contarOcupados).toHaveBeenCalledWith('g1', registrada.body.id);
    });
  });
});

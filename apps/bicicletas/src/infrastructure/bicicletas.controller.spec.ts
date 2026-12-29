import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Tokens, TokensJwt, SesionGuard } from '@app/comun';
import request from 'supertest';
import { BicicletasService } from '../application/bicicletas.service';
import { Bicicleta, EventoAsignacionEstacion } from '../domain/bicicleta';
import { BicicletaRepository } from '../domain/bicicleta.repository';
import { BicicletasController } from './bicicletas.controller';
import { AsignarBicicletaService } from '../application/asignar-bicicleta.service';
import { EstacionesPort } from '../domain/estaciones.port';
import { EventosBicicletaPort } from '../domain/eventos-bicicleta.port';

class BicicletasEnMemoria extends BicicletaRepository {
  readonly guardadas: Bicicleta[] = [];

  async crear(bicicleta: Bicicleta) {
    const repetida = this.guardadas.some(
      (b) => b.gestorId === bicicleta.gestorId && b.codigo === bicicleta.codigo,
    );
    if (!repetida) this.guardadas.push(bicicleta);
    return !repetida;
  }

  async listarDe(gestorId: string) {
    return this.guardadas.filter((b) => b.gestorId === gestorId);
  }

  async buscarPorId(gestorId: string, id: string): Promise<Bicicleta | null> {
    return (
      this.guardadas.find((bicicleta) => bicicleta.id === id && bicicleta.gestorId === gestorId) ??
      null
    );
  }

  async anclajesOcupados(gestorId: string, estacionId: string): Promise<number[]> {
    return this.guardadas.flatMap((bicicleta) =>
      bicicleta.gestorId === gestorId && bicicleta.ubicacionActual?.estacionId === estacionId
        ? [bicicleta.ubicacionActual.anclaje]
        : [],
    );
  }

  async guardarAsignacion(
    bicicletaAnterior: Bicicleta,
    evento: EventoAsignacionEstacion,
  ): Promise<boolean> {
    const bicicleta = await this.buscarPorId(bicicletaAnterior.gestorId, bicicletaAnterior.id);

    if (!bicicleta || bicicleta.estado !== 'DISPONIBLE') {
      return false;
    }

    if (
      bicicleta.ubicacionActual?.estacionId !== bicicletaAnterior.ubicacionActual?.estacionId ||
      bicicleta.ubicacionActual?.anclaje !== bicicletaAnterior.ubicacionActual?.anclaje
    ) {
      return false;
    }

    const ocupado = this.guardadas.some(
      (otra) =>
        otra.id !== bicicleta.id &&
        otra.gestorId === bicicleta.gestorId &&
        otra.ubicacionActual?.estacionId === evento.ubicacion.estacionId &&
        otra.ubicacionActual?.anclaje === evento.ubicacion.anclaje,
    );

    if (ocupado) {
      return false;
    }

    bicicleta.ubicacionActual = evento.ubicacion;
    bicicleta.historial.push(evento);

    return true;
  }

  async listarAsignadas(): Promise<Bicicleta[]> {
    return this.guardadas.filter((bicicleta) => bicicleta.ubicacionActual !== null);
  }
}

const bicicleta = { codigo: 'bici-001', modelo: 'Urbana 7V', fechaAlta: '2026-12-01' };

describe('API /bicicletas', () => {
  let app: INestApplication;
  let repositorio: BicicletasEnMemoria;
  const cookies: Record<string, string> = {};

  beforeAll(() => {
    process.env.JWT_SECRET = 'secreto-solo-para-pruebas-de-32-caracteres';
  });

  beforeEach(async () => {
    repositorio = new BicicletasEnMemoria();
    const modulo = await Test.createTestingModule({
      controllers: [BicicletasController],
      providers: [
        BicicletasService,
        SesionGuard,
        { provide: Tokens, useClass: TokensJwt },
        { provide: BicicletaRepository, useValue: repositorio },
        AsignarBicicletaService,
        {
          provide: EstacionesPort,
          useValue: {
            buscarPorId: jest.fn().mockResolvedValue(null),
          },
        },
        {
          provide: EventosBicicletaPort,
          useValue: {
            publicarAsignacion: jest.fn().mockResolvedValue(undefined),
          },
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
    request(app.getHttpServer()).post('/bicicletas').set('Cookie', cookies[gestorId]).send(datos);

  it('da de alta la bicicleta disponible, a nombre del gestor y con su histórico', async () => {
    const respuesta = await registrar('g1', bicicleta).expect(201);

    expect(respuesta.body).toMatchObject({
      codigo: 'BICI-001',
      modelo: 'Urbana 7V',
      fechaAlta: '2026-12-01',
      gestorId: 'g1',
      estado: 'DISPONIBLE',
    });
    expect(respuesta.body.historial).toHaveLength(1);
    expect(respuesta.body.historial[0]).toMatchObject({ tipo: 'ALTA', estado: 'DISPONIBLE' });
  });

  it('ignora un gestorId o un estado enviados en el cuerpo', async () => {
    const respuesta = await registrar('g1', {
      ...bicicleta,
      gestorId: 'g2',
      estado: 'AVERIADA',
    }).expect(201);

    expect(respuesta.body).toMatchObject({ gestorId: 'g1', estado: 'DISPONIBLE' });
  });

  it.each([
    ['sin código', { codigo: '' }],
    ['sin modelo', { modelo: '  ' }],
    ['sin fecha', { fechaAlta: '' }],
    ['fecha futura', { fechaAlta: '2999-01-01' }],
    ['fecha inexistente', { fechaAlta: '2026-02-31' }],
  ])('responde 400: %s', async (_caso, cambio) => {
    await registrar('g1', { ...bicicleta, ...cambio }).expect(400);

    expect(repositorio.guardadas).toHaveLength(0);
  });

  it('responde 409 si el código está repetido, también en otras mayúsculas', async () => {
    await registrar('g1', bicicleta).expect(201);

    await registrar('g1', { ...bicicleta, codigo: 'BICI-001' }).expect(409);
    expect(repositorio.guardadas).toHaveLength(1);
  });

  it('otro gestor puede usar el mismo código', async () => {
    await registrar('g1', bicicleta).expect(201);

    await registrar('g2', bicicleta).expect(201);
  });

  it('cada gestor lista solo sus bicicletas', async () => {
    await registrar('g1', bicicleta).expect(201);
    await registrar('g2', { ...bicicleta, codigo: 'OTRA' }).expect(201);

    const respuesta = await request(app.getHttpServer())
      .get('/bicicletas')
      .set('Cookie', cookies.g1)
      .expect(200);

    expect(respuesta.body.map((b: Bicicleta) => b.codigo)).toEqual(['BICI-001']);
  });

  it.each(['', 'sesion=inventado'])('responde 401 sin una sesión válida (%s)', async (cookie) => {
    await request(app.getHttpServer())
      .post('/bicicletas')
      .set('Cookie', cookie)
      .send(bicicleta)
      .expect(401);
    await request(app.getHttpServer()).get('/bicicletas').set('Cookie', cookie).expect(401);
  });
});

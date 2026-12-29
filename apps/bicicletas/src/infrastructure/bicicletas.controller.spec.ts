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

  const buscarEstacion = jest.fn();
  const publicarAsignacion = jest.fn();

  const estacion = {
    id: '0db4704c-8b2b-4556-81f3-a5d28d0ebc2c',
    gestorId: 'g1',
    capacidad: 1,
  };

  beforeAll(() => {
    process.env.JWT_SECRET = 'secreto-solo-para-pruebas-de-32-caracteres';
  });

  beforeEach(async () => {
    repositorio = new BicicletasEnMemoria();

    buscarEstacion
      .mockReset()
      .mockImplementation(async (gestorId: string, estacionId: string) =>
        gestorId === estacion.gestorId && estacionId === estacion.id ? estacion : null,
      );

    publicarAsignacion.mockReset().mockResolvedValue(undefined);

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
        AsignarBicicletaService,
        {
          provide: EstacionesPort,
          useValue: { buscarPorId: buscarEstacion },
        },
        {
          provide: EventosBicicletaPort,
          useValue: { publicarAsignacion },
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

  describe('Asignación de bicicletas a estaciones', () => {
    const asignar = (gestorId: string, bicicletaId: string, estacionId: string) =>
      request(app.getHttpServer())
        .post(`/bicicletas/${bicicletaId}/asignacion`)
        .set('Cookie', cookies[gestorId])
        .send({ estacionId });

    it('asigna una bicicleta a una estación con espacio disponible', async () => {
      const alta = await registrar('g1', bicicleta).expect(201);

      const respuesta = await asignar('g1', alta.body.id, estacion.id).expect(200);

      expect(respuesta.body).toMatchObject({
        id: alta.body.id,
        estado: 'DISPONIBLE',
        ubicacionActual: {
          estacionId: estacion.id,
          anclaje: 1,
        },
      });

      expect(respuesta.body.historial).toHaveLength(2);

      expect(respuesta.body.historial[1]).toMatchObject({
        tipo: 'ASIGNACION_ESTACION',
        estado: 'DISPONIBLE',
        ubicacion: {
          estacionId: estacion.id,
          anclaje: 1,
        },
      });

      expect(publicarAsignacion).toHaveBeenCalledTimes(1);

      const listado = await request(app.getHttpServer())
        .get('/bicicletas')
        .set('Cookie', cookies.g1)
        .expect(200);

      expect(listado.body[0].ubicacionActual).toEqual({
        estacionId: estacion.id,
        anclaje: 1,
      });
    });

    it('rechaza la asignación cuando la estación está llena', async () => {
      const primera = await registrar('g1', bicicleta).expect(201);

      const segunda = await registrar('g1', {
        ...bicicleta,
        codigo: 'BICI-002',
      }).expect(201);

      await asignar('g1', primera.body.id, estacion.id).expect(200);

      const respuesta = await asignar('g1', segunda.body.id, estacion.id).expect(409);

      expect(respuesta.body.message).toBe('La estación está llena');

      const listado = await request(app.getHttpServer())
        .get('/bicicletas')
        .set('Cookie', cookies.g1)
        .expect(200);

      const bicicletaNoAsignada = listado.body.find((b: Bicicleta) => b.id === segunda.body.id);

      expect(bicicletaNoAsignada.ubicacionActual).toBeNull();
      expect(bicicletaNoAsignada.historial).toHaveLength(1);

      expect(publicarAsignacion).toHaveBeenCalledTimes(1);
    });

    it('responde 404 si la estación no existe', async () => {
      const alta = await registrar('g1', bicicleta).expect(201);

      await asignar('g1', alta.body.id, 'estacion-inexistente').expect(404);

      expect(publicarAsignacion).not.toHaveBeenCalled();
    });

    it('responde 404 si otro gestor intenta asignar la bicicleta', async () => {
      const alta = await registrar('g1', bicicleta).expect(201);

      await asignar('g2', alta.body.id, estacion.id).expect(404);

      expect(publicarAsignacion).not.toHaveBeenCalled();
    });

    it('responde 400 si no se proporciona la estación', async () => {
      const alta = await registrar('g1', bicicleta).expect(201);

      await request(app.getHttpServer())
        .post(`/bicicletas/${alta.body.id}/asignacion`)
        .set('Cookie', cookies.g1)
        .send({})
        .expect(400);

      expect(publicarAsignacion).not.toHaveBeenCalled();
    });

    it('responde 401 si no hay una sesión válida', async () => {
      const alta = await registrar('g1', bicicleta).expect(201);

      await request(app.getHttpServer())
        .post(`/bicicletas/${alta.body.id}/asignacion`)
        .send({ estacionId: estacion.id })
        .expect(401);

      expect(publicarAsignacion).not.toHaveBeenCalled();
    });
  });
});

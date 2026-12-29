import { AsignarBicicletaService } from './asignar-bicicleta.service';
import { BicicletaRepository } from '../domain/bicicleta.repository';
import { EstacionesPort } from '../domain/estaciones.port';

import { Bicicleta, EstacionParaAsignacion, darDeAlta } from '../domain/bicicleta';

import { EventosBicicletaPort } from '../domain/eventos-bicicleta.port';

describe('AsignarBicicletaService', () => {
  let service: AsignarBicicletaService;
  let bicicletas: jest.Mocked<BicicletaRepository>;
  let estaciones: jest.Mocked<EstacionesPort>;
  let bicicleta: Bicicleta;
  let eventos: jest.Mocked<EventosBicicletaPort>;

  const gestorId = 'gestor-1';
  const bicicletaId = 'bicicleta-1';
  const estacionId = 'estacion-1';

  const estacion: EstacionParaAsignacion = {
    id: estacionId,
    gestorId,
    capacidad: 3,
  };

  beforeEach(() => {
    bicicleta = darDeAlta(bicicletaId, gestorId, {
      codigo: 'B001',
      modelo: 'Bicicleta urbana',
      fechaAlta: '2026-12-20',
    });

    bicicletas = {
      crear: jest.fn(),
      listarDe: jest.fn(),
      buscarPorId: jest.fn().mockResolvedValue(bicicleta),
      anclajesOcupados: jest.fn().mockResolvedValue([]),
      guardarAsignacion: jest.fn().mockResolvedValue(true),
      listarAsignadas: jest.fn().mockResolvedValue([]),
    };

    estaciones = {
      buscarPorId: jest.fn().mockResolvedValue(estacion),
    };

    eventos = {
      publicarAsignacion: jest.fn().mockResolvedValue(undefined),
    };

    service = new AsignarBicicletaService(bicicletas, estaciones, eventos);
  });

  describe('Asignación correcta', () => {
    it('asigna una bicicleta a una estación con anclajes libres', async () => {
      const resultado = await service.asignar(gestorId, bicicletaId, estacionId);

      expect(resultado.isRight()).toBe(true);

      expect(resultado.value).toMatchObject({
        id: bicicletaId,
        ubicacionActual: {
          estacionId,
          anclaje: 1,
        },
      });

      expect(bicicletas.buscarPorId).toHaveBeenCalledWith(gestorId, bicicletaId);

      expect(estaciones.buscarPorId).toHaveBeenCalledWith(gestorId, estacionId);

      expect(bicicletas.anclajesOcupados).toHaveBeenCalledWith(gestorId, estacionId);

      expect(bicicletas.guardarAsignacion).toHaveBeenCalledWith(bicicleta, {
        tipo: 'ASIGNACION_ESTACION',
        estado: 'DISPONIBLE',
        fecha: expect.any(Date),
        ubicacion: {
          estacionId,
          anclaje: 1,
        },
      });

      expect(eventos.publicarAsignacion).toHaveBeenCalledTimes(1);
      expect(eventos.publicarAsignacion).toHaveBeenCalledWith(bicicletaId, gestorId, null, {
        tipo: 'ASIGNACION_ESTACION',
        estado: 'DISPONIBLE',
        fecha: expect.any(Date),
        ubicacion: {
          estacionId,
          anclaje: 1,
        },
      });
    });

    it('asigna la bicicleta al único anclaje disponible', async () => {
      bicicletas.anclajesOcupados.mockResolvedValue([1, 2]);

      const resultado = await service.asignar(gestorId, bicicletaId, estacionId);

      expect(resultado.isRight()).toBe(true);

      expect(resultado.value).toMatchObject({
        ubicacionActual: {
          estacionId,
          anclaje: 3,
        },
      });

      expect(bicicletas.guardarAsignacion).toHaveBeenCalledTimes(1);
    });
  });

  describe('Asignaciones no válidas', () => {
    it('rechaza la asignación si la bicicleta no existe', async () => {
      bicicletas.buscarPorId.mockResolvedValue(null);

      const resultado = await service.asignar(gestorId, bicicletaId, estacionId);

      expect(resultado.isLeft()).toBe(true);

      expect(resultado.value).toMatchObject({
        mensaje: 'Bicicleta no encontrada',
      });

      expect(estaciones.buscarPorId).not.toHaveBeenCalled();
      expect(bicicletas.guardarAsignacion).not.toHaveBeenCalled();
      expect(eventos.publicarAsignacion).not.toHaveBeenCalled();
    });

    it('rechaza la asignación si la estación no existe', async () => {
      estaciones.buscarPorId.mockResolvedValue(null);

      const resultado = await service.asignar(gestorId, bicicletaId, estacionId);

      expect(resultado.isLeft()).toBe(true);

      expect(resultado.value).toMatchObject({
        mensaje: 'Estación no encontrada',
      });

      expect(bicicletas.anclajesOcupados).not.toHaveBeenCalled();
      expect(bicicletas.guardarAsignacion).not.toHaveBeenCalled();
      expect(eventos.publicarAsignacion).not.toHaveBeenCalled();
    });

    it('rechaza la asignación cuando la estación está llena', async () => {
      bicicletas.anclajesOcupados.mockResolvedValue([1, 2, 3]);

      const resultado = await service.asignar(gestorId, bicicletaId, estacionId);

      expect(resultado.isLeft()).toBe(true);

      expect(resultado.value).toMatchObject({
        tipo: 'CONFLICTO',
        mensaje: 'La estación está llena',
      });

      expect(bicicletas.guardarAsignacion).not.toHaveBeenCalled();

      expect(eventos.publicarAsignacion).not.toHaveBeenCalled();
    });

    it('devuelve un conflicto si no se puede guardar la asignación', async () => {
      bicicletas.guardarAsignacion.mockResolvedValue(false);

      const resultado = await service.asignar(gestorId, bicicletaId, estacionId);

      expect(resultado.isLeft()).toBe(true);

      expect(resultado.value).toMatchObject({
        tipo: 'CONFLICTO',
        mensaje: 'No se ha podido completar la asignación',
      });
      expect(eventos.publicarAsignacion).not.toHaveBeenCalled();
    });
  });

  describe('Asignación repetida', () => {
    it('no vuelve a guardar una bicicleta que ya está asignada a la estación', async () => {
      const ubicacion = {
        estacionId,
        anclaje: 1,
      };

      const bicicletaAsignada: Bicicleta = {
        ...bicicleta,
        ubicacionActual: ubicacion,
        historial: [
          ...bicicleta.historial,
          {
            tipo: 'ASIGNACION_ESTACION',
            estado: 'DISPONIBLE',
            fecha: new Date(),
            ubicacion,
          },
        ],
      };

      bicicletas.buscarPorId.mockResolvedValue(bicicletaAsignada);
      bicicletas.anclajesOcupados.mockResolvedValue([1]);

      const resultado = await service.asignar(gestorId, bicicletaId, estacionId);

      expect(resultado.isRight()).toBe(true);
      expect(resultado.value).toEqual(bicicletaAsignada);
      expect(bicicletas.guardarAsignacion).not.toHaveBeenCalled();
      expect(eventos.publicarAsignacion).not.toHaveBeenCalled();
    });
  });
});

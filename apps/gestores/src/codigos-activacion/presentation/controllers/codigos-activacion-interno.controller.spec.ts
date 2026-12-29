import { INestApplication, HttpStatus } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { conflicto, left, right, validacion } from '@app/comun';

import { CodigosActivacionService } from '../../application/services/codigos-activacion.service';
import { CodigosActivacionInternoController } from './codigos-activacion-interno.controller';
import { ServicioInternoGuard } from '../guards/servicio-interno.guard';

describe('CodigosActivacionInternoController', () => {
  let app: INestApplication;

  const token = 'token-exclusivo-de-pruebas';
  const tokenOriginal = process.env.INTERNAL_SERVICE_TOKEN;
  const ruta = '/interno/codigos-activacion';

  const datosValidos = {
    codigo: 'ABCD234EFG',
    usuarioId: '550e8400-e29b-41d4-a716-446655440000',
  };

  const operaciones = ['reservar', 'confirmar', 'liberar'] as const;

  const servicio = {
    reservar: jest.fn(),
    confirmar: jest.fn(),
    liberar: jest.fn(),
  };

  beforeAll(async () => {
    const modulo: TestingModule = await Test.createTestingModule({
      controllers: [CodigosActivacionInternoController],
      providers: [
        ServicioInternoGuard,
        {
          provide: CodigosActivacionService,
          useValue: servicio,
        },
      ],
    }).compile();

    app = modulo.createNestApplication();
    await app.init();
  });

  beforeEach(() => {
    jest.resetAllMocks();

    process.env.INTERNAL_SERVICE_TOKEN = token;

    servicio.reservar.mockResolvedValue(
      right({
        codigo: datosValidos.codigo,
        gestorId: 'gestor-1',
      }),
    );

    servicio.confirmar.mockResolvedValue(right(true));
    servicio.liberar.mockResolvedValue(right(true));
  });

  afterAll(async () => {
    if (tokenOriginal === undefined) {
      delete process.env.INTERNAL_SERVICE_TOKEN;
    } else {
      process.env.INTERNAL_SERVICE_TOKEN = tokenOriginal;
    }

    await app.close();
  });

  describe('Operaciones correctas', () => {
    it('reserva un código de activación', async () => {
      const respuesta = await request(app.getHttpServer())
        .post(`${ruta}/reservar`)
        .set('x-internal-token', token)
        .send(datosValidos)
        .expect(HttpStatus.OK);

      expect(respuesta.body).toEqual({
        codigo: datosValidos.codigo,
        gestorId: 'gestor-1',
      });

      expect(servicio.reservar).toHaveBeenCalledWith(datosValidos.codigo, datosValidos.usuarioId);
    });

    it('confirma un código de activación', async () => {
      const respuesta = await request(app.getHttpServer())
        .post(`${ruta}/confirmar`)
        .set('x-internal-token', token)
        .send(datosValidos)
        .expect(HttpStatus.OK);

      expect(respuesta.text).toBe('true');

      expect(servicio.confirmar).toHaveBeenCalledWith(datosValidos.codigo, datosValidos.usuarioId);
    });

    it('libera un código de activación', async () => {
      const respuesta = await request(app.getHttpServer())
        .post(`${ruta}/liberar`)
        .set('x-internal-token', token)
        .send(datosValidos)
        .expect(HttpStatus.OK);

      expect(respuesta.text).toBe('true');

      expect(servicio.liberar).toHaveBeenCalledWith(datosValidos.codigo, datosValidos.usuarioId);
    });
  });

  describe('Autenticación entre microservicios', () => {
    it.each(operaciones)('rechaza la operación %s sin token', async (operacion) => {
      await request(app.getHttpServer())
        .post(`${ruta}/${operacion}`)
        .send(datosValidos)
        .expect(HttpStatus.UNAUTHORIZED);

      expect(servicio[operacion]).not.toHaveBeenCalled();
    });

    it.each(operaciones)('rechaza la operación %s con un token incorrecto', async (operacion) => {
      await request(app.getHttpServer())
        .post(`${ruta}/${operacion}`)
        .set('x-internal-token', 'token-incorrecto')
        .send(datosValidos)
        .expect(HttpStatus.UNAUTHORIZED);

      expect(servicio[operacion]).not.toHaveBeenCalled();
    });

    it('rechaza la petición si no se ha configurado el token interno', async () => {
      delete process.env.INTERNAL_SERVICE_TOKEN;

      await request(app.getHttpServer())
        .post(`${ruta}/reservar`)
        .set('x-internal-token', token)
        .send(datosValidos)
        .expect(HttpStatus.UNAUTHORIZED);

      expect(servicio.reservar).not.toHaveBeenCalled();
    });
  });

  describe('Validación de los datos', () => {
    it.each(operaciones)('rechaza un código inválido en la operación %s', async (operacion) => {
      await request(app.getHttpServer())
        .post(`${ruta}/${operacion}`)
        .set('x-internal-token', token)
        .send({
          ...datosValidos,
          codigo: 'ABC',
        })
        .expect(HttpStatus.BAD_REQUEST);

      expect(servicio[operacion]).not.toHaveBeenCalled();
    });

    it.each(operaciones)(
      'rechaza un identificador de usuario inválido en la operación %s',
      async (operacion) => {
        await request(app.getHttpServer())
          .post(`${ruta}/${operacion}`)
          .set('x-internal-token', token)
          .send({
            ...datosValidos,
            usuarioId: 'usuario-invalido',
          })
          .expect(HttpStatus.BAD_REQUEST);

        expect(servicio[operacion]).not.toHaveBeenCalled();
      },
    );
  });

  describe('Errores de dominio', () => {
    it('devuelve un error si el código no existe', async () => {
      servicio.reservar.mockResolvedValue(left(validacion('Código de activación no válido')));

      const respuesta = await request(app.getHttpServer())
        .post(`${ruta}/reservar`)
        .set('x-internal-token', token)
        .send(datosValidos)
        .expect(HttpStatus.BAD_REQUEST);

      expect(respuesta.text).toContain('Código de activación no válido');
    });

    it.each(operaciones)(
      'devuelve un conflicto cuando no se permite la operación %s',
      async (operacion) => {
        servicio[operacion].mockResolvedValue(left(conflicto('Operación no permitida')));

        const respuesta = await request(app.getHttpServer())
          .post(`${ruta}/${operacion}`)
          .set('x-internal-token', token)
          .send(datosValidos)
          .expect(HttpStatus.CONFLICT);

        expect(respuesta.text).toContain('Operación no permitida');
      },
    );
  });
});

import { INestApplication, HttpStatus } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { conflicto, left, right, validacion } from '@app/comun';

import { UsuariosController } from './usuarios.controller';
import { UsuariosService } from '../../application/services/usuarios.service';
import { DatosRegistro, registrarUsuario } from '../../domain/entities/usuario';

describe('UsuariosController', () => {
  let app: INestApplication;

  const ruta = '/usuarios/registro';

  const datosValidos: DatosRegistro = {
    codigoActivacion: 'ABCD234EFG',
    nombre: 'Lucía',
    apellidos: 'Olmos Martínez',
    email: 'lucia@example.com',
    telefono: '600123456',
    fechaNacimiento: '1998-05-15',
    contrasena: 'Clave-segura-2026',
    consentimiento: true,
  };

  const usuario = registrarUsuario('usuario-1', 'gestor-1', datosValidos, 'hash-contrasena');

  const servicio = {
    registrar: jest.fn(),
  };

  beforeAll(async () => {
    const modulo: TestingModule = await Test.createTestingModule({
      controllers: [UsuariosController],
      providers: [
        {
          provide: UsuariosService,
          useValue: servicio,
        },
      ],
    }).compile();

    app = modulo.createNestApplication();
    await app.init();
  });

  beforeEach(() => {
    jest.resetAllMocks();
    servicio.registrar.mockResolvedValue(right(usuario));
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Registro correcto', () => {
    it('registra al usuario y devuelve HTTP 201', async () => {
      const respuesta = await request(app.getHttpServer())
        .post(ruta)
        .send(datosValidos)
        .expect(HttpStatus.CREATED);

      expect(respuesta.body).toEqual({
        id: usuario.id,
      });

      expect(servicio.registrar).toHaveBeenCalledWith(datosValidos);

      expect(respuesta.body).not.toHaveProperty('contrasena');
      expect(respuesta.body).not.toHaveProperty('passwordHash');
      expect(respuesta.body).not.toHaveProperty('codigoActivacion');
    });
  });

  describe('Datos inválidos', () => {
    it('rechaza un cuerpo que no sea un objeto de registro', async () => {
      await request(app.getHttpServer())
        .post(ruta)
        .set('Content-Type', 'application/json')
        .send([])
        .expect(HttpStatus.BAD_REQUEST);

      expect(servicio.registrar).not.toHaveBeenCalled();
    });

    it('devuelve HTTP 400 si los datos son inválidos', async () => {
      servicio.registrar.mockResolvedValue(left(validacion('Email no válido')));

      const respuesta = await request(app.getHttpServer())
        .post(ruta)
        .send({
          ...datosValidos,
          email: 'email-invalido',
        })
        .expect(HttpStatus.BAD_REQUEST);

      expect(respuesta.text).toContain('Email no válido');
    });

    it('devuelve HTTP 400 si el código no existe', async () => {
      servicio.registrar.mockResolvedValue(left(validacion('Código de activación no válido')));

      const respuesta = await request(app.getHttpServer())
        .post(ruta)
        .send(datosValidos)
        .expect(HttpStatus.BAD_REQUEST);

      expect(respuesta.text).toContain('Código de activación no válido');
    });
  });

  describe('Conflictos durante el registro', () => {
    it('devuelve HTTP 409 si el email ya está registrado', async () => {
      servicio.registrar.mockResolvedValue(left(conflicto('El email ya está registrado')));

      const respuesta = await request(app.getHttpServer())
        .post(ruta)
        .send(datosValidos)
        .expect(HttpStatus.CONFLICT);

      expect(respuesta.text).toContain('El email ya está registrado');
    });

    it('devuelve HTTP 409 si el código ya se ha utilizado', async () => {
      servicio.registrar.mockResolvedValue(left(conflicto('El código ya se ha utilizado')));

      const respuesta = await request(app.getHttpServer())
        .post(ruta)
        .send(datosValidos)
        .expect(HttpStatus.CONFLICT);

      expect(respuesta.text).toContain('El código ya se ha utilizado');
    });
  });
});

import { conflicto, left, right, validacion } from '@app/comun';

import { UsuariosService } from './usuarios.service';
import { DatosRegistro, registrarUsuario } from '../../../domain/entities/usuario';
import { UsuarioRepository } from '../../../domain/repositories/usuario.repository';
import { Cifrador } from '../../../domain/ports/cifrador';
import { CodigoActivacionPort } from '../../../domain/ports/codigo-activacion.port';

describe('UsuariosService', () => {
  let service: UsuariosService;
  let usuarios: jest.Mocked<UsuarioRepository>;
  let cifrador: jest.Mocked<Cifrador>;
  let codigos: jest.Mocked<CodigoActivacionPort>;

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

  beforeEach(() => {
    usuarios = {
      crear: jest.fn().mockResolvedValue(true),
      buscarPorEmail: jest.fn().mockResolvedValue(null),
    };

    cifrador = {
      cifrar: jest.fn().mockResolvedValue('hash-contrasena'),
    };

    codigos = {
      reservar: jest.fn().mockResolvedValue(
        right({
          codigo: datosValidos.codigoActivacion,
          gestorId: 'gestor-1',
        }),
      ),
      confirmar: jest.fn().mockResolvedValue(right(true)),
      liberar: jest.fn().mockResolvedValue(right(true)),
    };

    service = new UsuariosService(usuarios, cifrador, codigos);
  });

  describe('Registro correcto', () => {
    it('registra al usuario y confirma el uso del código', async () => {
      const resultado = await service.registrar(datosValidos);

      expect(resultado.isRight()).toBe(true);

      const usuarioId = codigos.reservar.mock.calls[0][1];

      expect(resultado.value).toEqual({
        id: usuarioId,
        gestorId: 'gestor-1',
        nombre: datosValidos.nombre,
        apellidos: datosValidos.apellidos,
        email: datosValidos.email,
        telefono: datosValidos.telefono,
        fechaNacimiento: datosValidos.fechaNacimiento,
        passwordHash: 'hash-contrasena',
        consentimiento: true,
      });

      expect(usuarios.buscarPorEmail).toHaveBeenCalledWith(datosValidos.email);

      expect(cifrador.cifrar).toHaveBeenCalledWith(datosValidos.contrasena);

      expect(codigos.reservar).toHaveBeenCalledWith(datosValidos.codigoActivacion, usuarioId);

      expect(usuarios.crear).toHaveBeenCalledWith(resultado.value);

      expect(codigos.confirmar).toHaveBeenCalledWith(datosValidos.codigoActivacion, usuarioId);

      expect(codigos.liberar).not.toHaveBeenCalled();

      expect(usuarios.crear.mock.invocationCallOrder[0]).toBeLessThan(
        codigos.confirmar.mock.invocationCallOrder[0],
      );
    });
  });

  describe('Datos de registro incorrectos', () => {
    it('rechaza un registro con datos inválidos', async () => {
      const resultado = await service.registrar({
        ...datosValidos,
        email: 'email-invalido',
      });

      expect(resultado.isLeft()).toBe(true);
      expect(resultado.value).toMatchObject({
        tipo: 'VALIDACION',
      });

      expect(usuarios.buscarPorEmail).not.toHaveBeenCalled();
      expect(cifrador.cifrar).not.toHaveBeenCalled();
      expect(codigos.reservar).not.toHaveBeenCalled();
      expect(usuarios.crear).not.toHaveBeenCalled();
    });

    it('rechaza un email que ya está registrado', async () => {
      const usuarioExistente = registrarUsuario(
        'usuario-existente',
        'gestor-1',
        datosValidos,
        'hash-existente',
      );

      usuarios.buscarPorEmail.mockResolvedValue(usuarioExistente);

      const resultado = await service.registrar(datosValidos);

      expect(resultado.isLeft()).toBe(true);
      expect(resultado.value).toMatchObject({
        tipo: 'CONFLICTO',
      });

      expect(cifrador.cifrar).not.toHaveBeenCalled();
      expect(codigos.reservar).not.toHaveBeenCalled();
      expect(usuarios.crear).not.toHaveBeenCalled();
    });
  });

  describe('Código de activación', () => {
    it('rechaza un código de activación inexistente', async () => {
      const error = validacion('Código de activación no válido');

      codigos.reservar.mockResolvedValue(left(error));

      const resultado = await service.registrar(datosValidos);

      expect(resultado.isLeft()).toBe(true);
      expect(resultado.value).toEqual(error);

      expect(usuarios.crear).not.toHaveBeenCalled();
      expect(codigos.confirmar).not.toHaveBeenCalled();
    });

    it('rechaza un código de activación utilizado', async () => {
      const error = conflicto('Este código ya se ha utilizado');

      codigos.reservar.mockResolvedValue(left(error));

      const resultado = await service.registrar(datosValidos);

      expect(resultado.isLeft()).toBe(true);
      expect(resultado.value).toEqual(error);

      expect(usuarios.crear).not.toHaveBeenCalled();
      expect(codigos.confirmar).not.toHaveBeenCalled();
    });
  });

  describe('Errores durante el registro', () => {
    it('libera el código si existe un conflicto al guardar el usuario', async () => {
      usuarios.crear.mockResolvedValue(false);

      const resultado = await service.registrar(datosValidos);
      const usuarioId = codigos.reservar.mock.calls[0][1];

      expect(resultado.isLeft()).toBe(true);
      expect(resultado.value).toMatchObject({
        tipo: 'CONFLICTO',
      });

      expect(codigos.liberar).toHaveBeenCalledWith(datosValidos.codigoActivacion, usuarioId);

      expect(codigos.confirmar).not.toHaveBeenCalled();
    });

    it('devuelve un error si no se puede liberar el código', async () => {
      usuarios.crear.mockResolvedValue(false);

      const error = conflicto('No se ha podido liberar el código');

      codigos.liberar.mockResolvedValue(left(error));

      const resultado = await service.registrar(datosValidos);

      expect(resultado.isLeft()).toBe(true);
      expect(resultado.value).toEqual(error);
      expect(codigos.confirmar).not.toHaveBeenCalled();
    });

    it('devuelve un error si no se puede confirmar el código', async () => {
      const error = conflicto('No se ha podido confirmar el código');

      codigos.confirmar.mockResolvedValue(left(error));

      const resultado = await service.registrar(datosValidos);

      expect(resultado.isLeft()).toBe(true);
      expect(resultado.value).toEqual(error);

      expect(usuarios.crear).toHaveBeenCalledTimes(1);
      expect(codigos.liberar).not.toHaveBeenCalled();
    });

    it('no reserva el código si falla el cifrado', async () => {
      cifrador.cifrar.mockRejectedValue(new Error('Error de cifrado'));

      await expect(service.registrar(datosValidos)).rejects.toThrow('Error de cifrado');

      expect(codigos.reservar).not.toHaveBeenCalled();
      expect(usuarios.crear).not.toHaveBeenCalled();
    });

    it('no confirma ni libera el código si falla inesperadamente la persistencia', async () => {
      usuarios.crear.mockRejectedValue(new Error('Error de persistencia'));

      await expect(service.registrar(datosValidos)).rejects.toThrow('Error de persistencia');

      expect(codigos.confirmar).not.toHaveBeenCalled();
      expect(codigos.liberar).not.toHaveBeenCalled();
    });
  });
});

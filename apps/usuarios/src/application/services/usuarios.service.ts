import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { DomainError, Either, conflicto, left, right } from '@app/comun';

import {
  Usuario,
  DatosRegistro,
  validarRegistro,
  registrarUsuario,
} from '../../../domain/entities/usuario';

import { UsuarioRepository } from '../../../domain/repositories/usuario.repository';
import { Cifrador } from '../../../domain/ports/cifrador';
import { CodigoActivacionPort } from '../../../domain/ports/codigo-activacion.port';

@Injectable()
export class UsuariosService {
  constructor(
    private readonly usuarios: UsuarioRepository,
    private readonly cifrador: Cifrador,
    private readonly codigos: CodigoActivacionPort,
  ) {}

  async registrar(datos: Partial<DatosRegistro>): Promise<Either<DomainError, Usuario>> {
    const validados = validarRegistro(datos);

    if (validados.isLeft()) {
      return left(validados.value);
    }

    const datosValidados = validados.value;

    const existente = await this.usuarios.buscarPorEmail(datosValidados.email);

    if (existente) {
      return left(conflicto('Ya existe un usuario con ese email'));
    }

    const id = randomUUID();
    const passwordHash = await this.cifrador.cifrar(datosValidados.contrasena);

    const reserva = await this.codigos.reservar(datosValidados.codigoActivacion, id);

    if (reserva.isLeft()) {
      return left(reserva.value);
    }

    const usuario = registrarUsuario(id, reserva.value.gestorId, datosValidados, passwordHash);

    const creado = await this.usuarios.crear(usuario);

    if (!creado) {
      const liberado = await this.codigos.liberar(datosValidados.codigoActivacion, id);

      if (liberado.isLeft()) {
        return left(liberado.value);
      }

      return left(conflicto('Ya existe un usuario con ese email'));
    }

    const confirmacion = await this.codigos.confirmar(datosValidados.codigoActivacion, id);

    if (confirmacion.isLeft()) {
      return left(confirmacion.value);
    }

    return right(usuario);
  }
}

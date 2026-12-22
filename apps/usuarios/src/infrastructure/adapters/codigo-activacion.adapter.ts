import { Injectable } from '@nestjs/common';
import { DomainError, Either, conflicto, left, right, validacion } from '@app/comun';

import { CodigoActivacionPort, CodigoReservado } from '../../domain/ports/codigo-activacion.port';

@Injectable()
export class CodigoActivacionAdapter extends CodigoActivacionPort {
  async reservar(codigo: string, usuarioId: string): Promise<Either<DomainError, CodigoReservado>> {
    const resultado = await this.enviar('reservar', codigo, usuarioId);

    if (resultado.isLeft()) {
      return left(resultado.value);
    }

    const valor = resultado.value;

    if (
      typeof valor !== 'object' ||
      valor === null ||
      !('codigo' in valor) ||
      !('gestorId' in valor) ||
      valor.codigo !== codigo ||
      typeof valor.gestorId !== 'string' ||
      !valor.gestorId
    ) {
      throw new Error('Respuesta de reserva incorrecta');
    }

    return right({
      codigo: valor.codigo,
      gestorId: valor.gestorId,
    });
  }

  async confirmar(codigo: string, usuarioId: string): Promise<Either<DomainError, true>> {
    return this.completar('confirmar', codigo, usuarioId);
  }

  async liberar(codigo: string, usuarioId: string): Promise<Either<DomainError, true>> {
    return this.completar('liberar', codigo, usuarioId);
  }

  private async completar(
    operacion: 'confirmar' | 'liberar',
    codigo: string,
    usuarioId: string,
  ): Promise<Either<DomainError, true>> {
    const resultado = await this.enviar(operacion, codigo, usuarioId);

    if (resultado.isLeft()) {
      return left(resultado.value);
    }

    if (resultado.value !== true) {
      throw new Error(`Respuesta incorrecta al ${operacion} el código`);
    }

    return right(true as const);
  }

  private async enviar(
    operacion: 'reservar' | 'confirmar' | 'liberar',
    codigo: string,
    usuarioId: string,
  ): Promise<Either<DomainError, unknown>> {
    const url = process.env.GESTORES_URL;
    const token = process.env.INTERNAL_SERVICE_TOKEN;

    if (!url || !token) {
      throw new Error('Comunicación con gestores no configurada');
    }

    const respuesta = await fetch(
      `${url.replace(/\/+$/, '')}/interno/codigos-activacion/${operacion}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-internal-token': token,
        },
        body: JSON.stringify({ codigo, usuarioId }),
        signal: AbortSignal.timeout(5000),
        redirect: 'error',
      },
    );

    if (respuesta.status === 400 || respuesta.status === 409) {
      const cuerpo: unknown = await respuesta.json();

      const mensaje =
        typeof cuerpo === 'object' &&
        cuerpo !== null &&
        'message' in cuerpo &&
        typeof cuerpo.message === 'string'
          ? cuerpo.message
          : 'Operación de activación no permitida';

      return respuesta.status === 400 ? left(validacion(mensaje)) : left(conflicto(mensaje));
    }

    if (!respuesta.ok) {
      throw new Error(`Error de comunicación con gestores: HTTP ${respuesta.status}`);
    }

    const cuerpo: unknown = await respuesta.json();

    return right(cuerpo);
  }
}

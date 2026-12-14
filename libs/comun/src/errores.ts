import { BadRequestException, HttpException, NotFoundException } from '@nestjs/common';

export type TipoError = 'VALIDACION' | 'NO_ENCONTRADO';

export interface DomainError {
  tipo: TipoError;
  mensaje: string;
}

export const validacion = (mensaje: string): DomainError => ({ tipo: 'VALIDACION', mensaje });
export const noEncontrado = (mensaje: string): DomainError => ({ tipo: 'NO_ENCONTRADO', mensaje });

// Traducción del error de dominio a HTTP; solo la usan los controladores.
export function aHttp(error: DomainError): HttpException {
  return error.tipo === 'NO_ENCONTRADO'
    ? new NotFoundException(error.mensaje)
    : new BadRequestException(error.mensaje);
}

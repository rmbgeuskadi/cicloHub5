import {
  BadRequestException,
  ConflictException,
  HttpException,
  NotFoundException,
} from '@nestjs/common';

export type TipoError = 'VALIDACION' | 'NO_ENCONTRADO' | 'CONFLICTO';

export interface DomainError {
  tipo: TipoError;
  mensaje: string;
}

export const validacion = (mensaje: string): DomainError => ({ tipo: 'VALIDACION', mensaje });
export const noEncontrado = (mensaje: string): DomainError => ({ tipo: 'NO_ENCONTRADO', mensaje });
export const conflicto = (mensaje: string): DomainError => ({ tipo: 'CONFLICTO', mensaje });

// Traducción del error de dominio a HTTP; solo la usan los controladores.
export function aHttp(error: DomainError): HttpException {
  switch (error.tipo) {
    case 'NO_ENCONTRADO':
      return new NotFoundException(error.mensaje);
    case 'CONFLICTO':
      return new ConflictException(error.mensaje);
    default:
      return new BadRequestException(error.mensaje);
  }
}

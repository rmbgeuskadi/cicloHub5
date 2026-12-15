import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

export type TipoError =
  'VALIDACION' | 'NO_ENCONTRADO' | 'CONFLICTO' | 'NO_AUTORIZADO' | 'DEMASIADOS_INTENTOS';

export interface DomainError {
  tipo: TipoError;
  mensaje: string;
}

export const validacion = (mensaje: string): DomainError => ({ tipo: 'VALIDACION', mensaje });
export const noEncontrado = (mensaje: string): DomainError => ({ tipo: 'NO_ENCONTRADO', mensaje });
export const conflicto = (mensaje: string): DomainError => ({ tipo: 'CONFLICTO', mensaje });
export const noAutorizado = (mensaje: string): DomainError => ({ tipo: 'NO_AUTORIZADO', mensaje });
export const demasiadosIntentos = (mensaje: string): DomainError => ({
  tipo: 'DEMASIADOS_INTENTOS',
  mensaje,
});

// Traducción del error de dominio a HTTP; solo la usan los controladores.
export function aHttp(error: DomainError): HttpException {
  switch (error.tipo) {
    case 'NO_ENCONTRADO':
      return new NotFoundException(error.mensaje);
    case 'CONFLICTO':
      return new ConflictException(error.mensaje);
    case 'NO_AUTORIZADO':
      return new UnauthorizedException(error.mensaje);
    case 'DEMASIADOS_INTENTOS':
      return new HttpException(error.mensaje, HttpStatus.TOO_MANY_REQUESTS);
    default:
      return new BadRequestException(error.mensaje);
  }
}

import { conflicto, DomainError, Either, left, right } from '@app/comun';
import { randomInt } from 'node:crypto';

export type EstadoCodigo = 'ACTIVO' | 'RESERVADO' | 'USADO';

export interface CodigoActivacion {
  codigo: string;
  // Gestor que lo ha generado: cada gestor solo ve los suyos.
  gestorId: string;
  estado: EstadoCodigo;
  creadoEn: Date;
}

export interface CodigoConReserva extends CodigoActivacion {
  usuarioId: string | null;
}

export const LONGITUD_CODIGO = 10;
// Sin 0, O, 1, I ni L, que se confunden al copiarlos a mano.
const ALFABETO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

// randomInt es aleatorio criptográfico: el código no se puede adivinar (Math.random sí).
export function generarCodigo(gestorId: string): CodigoActivacion {
  const codigo = Array.from(
    { length: LONGITUD_CODIGO },
    () => ALFABETO[randomInt(ALFABETO.length)],
  ).join('');
  return { codigo, gestorId, estado: 'ACTIVO', creadoEn: new Date() };
}

// Un código sirve una única vez.
export function usarCodigo(codigo: CodigoActivacion): Either<DomainError, CodigoActivacion> {
  if (codigo.estado === 'USADO') return left(conflicto('Este código ya se ha utilizado'));

  if (codigo.estado === 'RESERVADO') return left(conflicto('Este código está reservado'));

  return right<CodigoActivacion>({ ...codigo, estado: 'USADO' });
}

export function reservarCodigo(
  codigo: CodigoConReserva,
  usuarioId: string,
): Either<DomainError, CodigoConReserva> {
  if (codigo.estado === 'RESERVADO' && codigo.usuarioId === usuarioId) {
    return right(codigo);
  }

  if (codigo.estado !== 'ACTIVO') {
    return left(conflicto('El código de activación no está disponible'));
  }

  return right<CodigoConReserva>({
    ...codigo,
    estado: 'RESERVADO',
    usuarioId,
  });
}

export function liberarCodigo(
  codigo: CodigoConReserva,
  usuarioId: string,
): Either<DomainError, CodigoConReserva> {
  if (codigo.estado === 'ACTIVO') {
    return right(codigo);
  }

  if (codigo.estado !== 'RESERVADO' || codigo.usuarioId !== usuarioId) {
    return left(conflicto('No se puede liberar esta reserva'));
  }

  return right<CodigoConReserva>({
    ...codigo,
    estado: 'ACTIVO',
    usuarioId: null,
  });
}

export function confirmarCodigo(
  codigo: CodigoConReserva,
  usuarioId: string,
): Either<DomainError, CodigoConReserva> {
  if (codigo.estado === 'USADO' && codigo.usuarioId === usuarioId) {
    return right(codigo);
  }

  if (codigo.estado !== 'RESERVADO' || codigo.usuarioId !== usuarioId) {
    return left(conflicto('El código no pertenece a esta reserva'));
  }

  return right<CodigoConReserva>({
    ...codigo,
    estado: 'USADO',
  });
}

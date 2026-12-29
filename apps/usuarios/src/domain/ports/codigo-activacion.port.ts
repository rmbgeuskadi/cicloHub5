import { DomainError, Either } from '@app/comun';

export interface CodigoReservado {
  codigo: string;
  gestorId: string;
}

export abstract class CodigoActivacionPort {
  abstract reservar(
    codigo: string,
    usuarioId: string,
  ): Promise<Either<DomainError, CodigoReservado>>;

  abstract confirmar(codigo: string, usuarioId: string): Promise<Either<DomainError, true>>;

  abstract liberar(codigo: string, usuarioId: string): Promise<Either<DomainError, true>>;
}

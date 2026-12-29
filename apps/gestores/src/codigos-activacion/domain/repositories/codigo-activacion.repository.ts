import { CodigoActivacion } from '../entities/codigo-activacion';
import { DomainError, Either } from '@app/comun';

export interface CodigoReservado {
  codigo: string;
  gestorId: string;
}

export abstract class CodigoActivacionRepository {
  // Devuelve false si ese código ya existe.
  abstract crear(codigo: CodigoActivacion): Promise<boolean>;
  abstract listarDe(gestorId: string): Promise<CodigoActivacion[]>;

  abstract reservar(
    codigo: string,
    usuarioId: string,
  ): Promise<Either<DomainError, CodigoReservado>>;

  abstract confirmar(codigo: string, usuarioId: string): Promise<Either<DomainError, true>>;

  abstract liberar(codigo: string, usuarioId: string): Promise<Either<DomainError, true>>;
}

import { conflicto, DomainError, Either, left, right } from '@app/comun';
import { Injectable } from '@nestjs/common';
import { CodigoActivacion, generarCodigo } from '../../domain/entities/codigo-activacion';
import { CodigoActivacionRepository } from '../../domain/repositories/codigo-activacion.repository';

const MAX_INTENTOS = 5;

@Injectable()
export class CodigosActivacionService {
  constructor(private readonly codigos: CodigoActivacionRepository) {}

  // Si el código ya existe (muy improbable), se prueba con otro.
  async generar(gestorId: string): Promise<Either<DomainError, CodigoActivacion>> {
    for (let intento = 0; intento < MAX_INTENTOS; intento++) {
      const codigo = generarCodigo(gestorId);
      if (await this.codigos.crear(codigo)) return right(codigo);
    }
    return left(conflicto('No se ha podido generar un código único. Inténtalo de nuevo'));
  }

  listar(gestorId: string): Promise<CodigoActivacion[]> {
    return this.codigos.listarDe(gestorId);
  }

  reservar(codigo: string, usuarioId: string) {
    return this.codigos.reservar(codigo, usuarioId);
  }

  confirmar(codigo: string, usuarioId: string) {
    return this.codigos.confirmar(codigo, usuarioId);
  }

  liberar(codigo: string, usuarioId: string) {
    return this.codigos.liberar(codigo, usuarioId);
  }
}

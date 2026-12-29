import { conflicto, DomainError, Either, left, right } from '@app/comun';
import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import {
  Bicicleta,
  DatosBicicleta,
  darDeAlta,
  validarBicicleta,
} from '../../domain/entities/bicicleta';
import { BicicletaRepository } from '../../domain/repositories/bicicleta.repository';

@Injectable()
export class BicicletasService {
  constructor(private readonly bicicletas: BicicletaRepository) {}

  async registrar(
    gestorId: string,
    datos: Partial<Record<keyof DatosBicicleta, unknown>>,
  ): Promise<Either<DomainError, Bicicleta>> {
    const validados = validarBicicleta(datos);
    if (validados.isLeft()) return left(validados.value);

    const bicicleta = darDeAlta(randomUUID(), gestorId, validados.value);
    if (!(await this.bicicletas.crear(bicicleta))) {
      return left(conflicto('Ya tienes una bicicleta con ese código'));
    }
    return right(bicicleta);
  }

  listar(gestorId: string): Promise<Bicicleta[]> {
    return this.bicicletas.listarDe(gestorId);
  }
}

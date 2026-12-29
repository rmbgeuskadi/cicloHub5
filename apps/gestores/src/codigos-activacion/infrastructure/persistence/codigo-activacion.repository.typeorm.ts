import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import {
  CodigoActivacion,
  CodigoConReserva,
  reservarCodigo,
  confirmarCodigo,
  liberarCodigo,
} from '../../domain/entities/codigo-activacion';
import {
  CodigoActivacionRepository,
  CodigoReservado,
} from '../../domain/repositories/codigo-activacion.repository';
import { CodigoActivacionEntity } from './codigo-activacion.entity';

import { DomainError, Either, left, right, validacion } from '@app/comun';

// Código de PostgreSQL para una restricción de unicidad incumplida.
const DUPLICADO = '23505';

@Injectable()
export class CodigoActivacionRepositoryTypeOrm extends CodigoActivacionRepository {
  constructor(
    @InjectRepository(CodigoActivacionEntity)
    private readonly repo: Repository<CodigoActivacionEntity>,
  ) {
    super();
  }

  async crear(codigo: CodigoActivacion): Promise<boolean> {
    try {
      await this.repo.insert({ ...codigo });
      return true;
    } catch (error) {
      const causa = error instanceof QueryFailedError && Reflect.get(error.driverError, 'code');
      if (causa === DUPLICADO) return false;
      throw error;
    }
  }

  listarDe(gestorId: string): Promise<CodigoActivacion[]> {
    return this.repo.find({ where: { gestorId }, order: { creadoEn: 'DESC' } });
  }

  async reservar(codigo: string, usuarioId: string): Promise<Either<DomainError, CodigoReservado>> {
    const resultado = await this.actualizar(codigo, (existente) =>
      reservarCodigo(existente, usuarioId),
    );

    if (resultado.isLeft()) {
      return left(resultado.value);
    }

    return right({
      codigo: resultado.value.codigo,
      gestorId: resultado.value.gestorId,
    });
  }

  async confirmar(codigo: string, usuarioId: string): Promise<Either<DomainError, true>> {
    const resultado = await this.actualizar(codigo, (existente) =>
      confirmarCodigo(existente, usuarioId),
    );

    return resultado.isLeft() ? left(resultado.value) : right(true as const);
  }

  async liberar(codigo: string, usuarioId: string): Promise<Either<DomainError, true>> {
    const resultado = await this.actualizar(codigo, (existente) =>
      liberarCodigo(existente, usuarioId),
    );

    return resultado.isLeft() ? left(resultado.value) : right(true as const);
  }

  private actualizar(
    codigo: string,
    operacion: (existente: CodigoConReserva) => Either<DomainError, CodigoConReserva>,
  ): Promise<Either<DomainError, CodigoConReserva>> {
    return this.repo.manager.transaction(async (manager) => {
      const repo = manager.getRepository(CodigoActivacionEntity);

      const existente = await repo
        .createQueryBuilder('activacion')
        .addSelect('activacion.usuarioId')
        .setLock('pessimistic_write')
        .where('activacion.codigo = :codigo', { codigo })
        .getOne();

      if (!existente) {
        return left(validacion('Código de activación no válido'));
      }

      const resultado = operacion(existente);

      if (resultado.isLeft()) {
        return left(resultado.value);
      }

      const actualizado = resultado.value;

      if (
        actualizado.estado !== existente.estado ||
        actualizado.usuarioId !== existente.usuarioId
      ) {
        await repo.update(
          { codigo },
          {
            estado: actualizado.estado,
            usuarioId: actualizado.usuarioId,
          },
        );
      }

      return right(actualizado);
    });
  }
}

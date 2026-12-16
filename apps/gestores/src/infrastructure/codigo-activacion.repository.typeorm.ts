import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { CodigoActivacion } from '../domain/codigo-activacion';
import { CodigoActivacionRepository } from '../domain/codigo-activacion.repository';
import { CodigoActivacionEntity } from './codigo-activacion.entity';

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
}

import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { Estacion } from '../domain/estacion';
import { EstacionRepository } from '../domain/estacion.repository';
import { EstacionEntity } from './estacion.entity';

// Código de PostgreSQL para una restricción de unicidad incumplida.
const DUPLICADO = '23505';

@Injectable()
export class EstacionRepositoryTypeOrm extends EstacionRepository {
  constructor(@InjectRepository(EstacionEntity) private readonly repo: Repository<EstacionEntity>) {
    super();
  }

  async crear(estacion: Estacion): Promise<boolean> {
    try {
      await this.repo.insert({ ...estacion });
      return true;
    } catch (error) {
      const codigo = error instanceof QueryFailedError && Reflect.get(error.driverError, 'code');
      if (codigo === DUPLICADO) return false;
      throw error;
    }
  }

  listarDe(gestorId: string): Promise<Estacion[]> {
    return this.repo.find({ where: { gestorId }, order: { nombre: 'ASC' } });
  }

  listarTodas(): Promise<Estacion[]> {
    return this.repo.find();
  }
}

import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { OcupacionEstacion } from '../domain/ocupacion-estacion';
import { OcupacionEstacionRepository } from '../domain/ocupacion-estacion.repository';
import { OcupacionEstacionEntity } from './ocupacion-estacion.entity';

@Injectable()
export class OcupacionEstacionRepositoryTypeOrm extends OcupacionEstacionRepository {
  constructor(
    @InjectRepository(OcupacionEstacionEntity)
    private readonly repo: Repository<OcupacionEstacionEntity>,
  ) {
    super();
  }

  async guardar(ocupacion: OcupacionEstacion): Promise<void> {
    await this.repo.upsert(ocupacion, ['bicicletaId']);
  }

  contarOcupados(gestorId: string, estacionId: string): Promise<number> {
    return this.repo.count({
      where: {
        gestorId,
        estacionId,
      },
    });
  }
}

import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { MoreThan, QueryFailedError, Repository } from 'typeorm';
import { Gestor } from '../../domain/entities/gestor';
import { GestorRepository } from '../../domain/repositories/gestor.repository';
import { GestorEntity } from './gestor.entity';

// Código de PostgreSQL para una restricción de unicidad incumplida.
const DUPLICADO = '23505';

@Injectable()
export class GestorRepositoryTypeOrm extends GestorRepository {
  constructor(@InjectRepository(GestorEntity) private readonly repo: Repository<GestorEntity>) {
    super();
  }

  async crear(gestor: Gestor): Promise<boolean> {
    try {
      await this.repo.insert({ ...gestor });
      return true;
    } catch (error) {
      const codigo = error instanceof QueryFailedError && Reflect.get(error.driverError, 'code');
      if (codigo === DUPLICADO) return false;
      throw error;
    }
  }

  // Una sola sentencia: el enlace no puede usarse dos veces aunque lleguen a la vez.
  async activar(invitacionHash: string, passwordHash: string): Promise<boolean> {
    const resultado = await this.repo.update(
      { invitacionHash, invitacionCaduca: MoreThan(new Date()) },
      { passwordHash, invitacionHash: null, invitacionCaduca: null },
    );
    return resultado.affected === 1;
  }

  buscar(id: string): Promise<Gestor | null> {
    return this.repo.findOneBy({ id });
  }

  buscarPorEmail(email: string): Promise<Gestor | null> {
    return this.repo.findOneBy({ email });
  }

  listar(): Promise<Gestor[]> {
    return this.repo.find({ order: { nombre: 'ASC' } });
  }
}

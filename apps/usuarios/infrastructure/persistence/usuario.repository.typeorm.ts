import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';

import { Usuario } from '../../domain/entities/usuario';
import { UsuarioRepository } from '../../domain/repositories/usuario.repository';
import { UsuarioEntity } from './usuario.entity';

const DUPLICADO = '23505';

@Injectable()
export class UsuarioRepositoryTypeOrm extends UsuarioRepository {
  constructor(
    @InjectRepository(UsuarioEntity)
    private readonly repo: Repository<UsuarioEntity>,
  ) {
    super();
  }

  async crear(usuario: Usuario): Promise<boolean> {
    try {
      await this.repo.insert({ ...usuario });

      return true;
    } catch (error) {
      if (error instanceof QueryFailedError) {
        const causa = Reflect.get(error.driverError, 'code');
        const restriccion = Reflect.get(error.driverError, 'constraint');

        if (causa === DUPLICADO && restriccion === 'uq_usuarios_email') {
          return false;
        }
      }

      throw error;
    }
  }

  buscarPorEmail(email: string): Promise<Usuario | null> {
    return this.repo.findOne({
      where: { email },
    });
  }
}

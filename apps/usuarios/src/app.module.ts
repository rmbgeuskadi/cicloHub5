import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { UsuariosService } from './application/services/usuarios.service';
import { UsuarioRepository } from './domain/repositories/usuario.repository';
import { Cifrador } from './domain/ports/cifrador';
import { CodigoActivacionPort } from './domain/ports/codigo-activacion.port';

import { UsuarioEntity } from './infrastructure/persistence/usuario.entity';
import { UsuarioRepositoryTypeOrm } from './infrastructure/persistence/usuario.repository.typeorm';
import { CifradorBcrypt } from './infrastructure/adapters/cifrador.bcrypt';
import { CodigoActivacionAdapter } from './infrastructure/adapters/codigo-activacion.adapter';
import { UsuariosController } from './presentation/controllers/usuarios.controller';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      useFactory: () => ({
        type: 'postgres',
        host: process.env.POSTGRES_HOST ?? '127.0.0.1',
        port: Number(process.env.POSTGRES_PORT ?? 5433),
        database: process.env.POSTGRES_DB,
        username: process.env.POSTGRES_USER,
        password: process.env.POSTGRES_PASSWORD,
        schema: process.env.POSTGRES_SCHEMA,
        entities: [UsuarioEntity],
        synchronize: process.env.NODE_ENV !== 'production',
      }),
    }),
    TypeOrmModule.forFeature([UsuarioEntity]),
  ],
  controllers: [UsuariosController],
  providers: [
    {
      provide: UsuarioRepository,
      useClass: UsuarioRepositoryTypeOrm,
    },
    {
      provide: Cifrador,
      useClass: CifradorBcrypt,
    },
    {
      provide: CodigoActivacionPort,
      useClass: CodigoActivacionAdapter,
    },
    {
      provide: UsuariosService,
      useFactory: (
        usuarios: UsuarioRepository,
        cifrador: Cifrador,
        codigos: CodigoActivacionPort,
      ) => new UsuariosService(usuarios, cifrador, codigos),
      inject: [UsuarioRepository, Cifrador, CodigoActivacionPort],
    },
  ],
})
export class AppModule {}

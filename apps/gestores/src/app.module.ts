import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GestoresService } from './application/gestores.service';
import { PlanesService } from './application/planes.service';
import { SesionService } from './application/sesion.service';
import { Cifrador } from './domain/cifrador';
import { ControlIntentos } from './domain/control-intentos';
import { Correo } from './domain/correo';
import { GestorRepository } from './domain/gestor.repository';
import { PlanRepository } from './domain/plan.repository';
import { Tokens } from './domain/tokens';
import { CifradorBcrypt } from './infrastructure/cifrador.bcrypt';
import { CorreoSmtp } from './infrastructure/correo.smtp';
import { GestorEntity } from './infrastructure/gestor.entity';
import { GestorRepositoryTypeOrm } from './infrastructure/gestor.repository.typeorm';
import { GestoresController } from './infrastructure/gestores.controller';
import { PlanEntity } from './infrastructure/plan.entity';
import { PlanRepositoryTypeOrm } from './infrastructure/plan.repository.typeorm';
import { PlanesController } from './infrastructure/planes.controller';
import { SesionController } from './infrastructure/sesion.controller';
import { SesionGuard } from './infrastructure/sesion.guard';
import { TokensJwt } from './infrastructure/tokens.jwt';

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
        entities: [PlanEntity, GestorEntity],
        // Solo en desarrollo crea las tablas automáticamente. En producción, migraciones.
        synchronize: process.env.NODE_ENV !== 'production',
      }),
    }),
    TypeOrmModule.forFeature([PlanEntity, GestorEntity]),
  ],
  controllers: [PlanesController, GestoresController, SesionController],
  providers: [
    PlanesService,
    GestoresService,
    { provide: PlanRepository, useClass: PlanRepositoryTypeOrm },
    { provide: GestorRepository, useClass: GestorRepositoryTypeOrm },
    { provide: Cifrador, useClass: CifradorBcrypt },
    { provide: Correo, useClass: CorreoSmtp },
    SesionService,
    SesionGuard,
    { provide: Tokens, useClass: TokensJwt },
    { provide: ControlIntentos, useFactory: () => new ControlIntentos() },
  ],
})
export class AppModule {}

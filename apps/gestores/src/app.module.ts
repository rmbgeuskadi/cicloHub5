import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EstacionesService } from './application/estaciones.service';
import { GestoresService } from './application/gestores.service';
import { PlanesService } from './application/planes.service';
import { SesionService } from './application/sesion.service';
import { Cifrador } from './domain/cifrador';
import { ControlIntentos } from './domain/control-intentos';
import { Correo } from './domain/correo';
import { EstacionRepository } from './domain/estacion.repository';
import { GestorRepository } from './domain/gestor.repository';
import { PlanRepository } from './domain/plan.repository';
import { Tokens, SesionGuard, TokensJwt } from '@app/comun';
import { CifradorBcrypt } from './infrastructure/cifrador.bcrypt';
import { CorreoSmtp } from './infrastructure/correo.smtp';
import { EstacionEntity } from './infrastructure/estacion.entity';
import { EstacionRepositoryTypeOrm } from './infrastructure/estacion.repository.typeorm';
import { EstacionesController } from './infrastructure/estaciones.controller';
import { GestorEntity } from './infrastructure/gestor.entity';
import { GestorRepositoryTypeOrm } from './infrastructure/gestor.repository.typeorm';
import { GestoresController } from './infrastructure/gestores.controller';
import { PlanEntity } from './infrastructure/plan.entity';
import { PlanRepositoryTypeOrm } from './infrastructure/plan.repository.typeorm';
import { PlanesController } from './infrastructure/planes.controller';
import { SesionController } from './infrastructure/sesion.controller';
import { CodigosActivacionService } from './application/codigos-activacion.service';
import { CodigoActivacionRepository } from './domain/codigo-activacion.repository';
import { CodigoActivacionEntity } from './infrastructure/codigo-activacion.entity';
import { CodigoActivacionRepositoryTypeOrm } from './infrastructure/codigo-activacion.repository.typeorm';
import { CodigosActivacionController } from './infrastructure/codigos-activacion.controller';
import { BicicletasProxyController } from './infrastructure/bicicletas.proxy.controller';
import { EventosEstacionPort } from './domain/eventos-estacion.port';
import { EventosEstacionRabbitMQ } from './infrastructure/eventos-estacion.rabbitmq';
import { OcupacionEstacionEntity } from './infrastructure/ocupacion-estacion.entity';
import { OcupacionEstacionRepository } from './domain/ocupacion-estacion.repository';
import { OcupacionEstacionRepositoryTypeOrm } from './infrastructure/ocupacion-estacion.repository.typeorm';
import { BicicletasEventosController } from './infrastructure/bicicletas.eventos.controller';
import { CodigosActivacionInternoController } from './infrastructure/codigos-activacion-interno.controller';
import { ServicioInternoGuard } from './infrastructure/servicio-interno.guard';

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
        entities: [
          PlanEntity,
          GestorEntity,
          EstacionEntity,
          CodigoActivacionEntity,
          OcupacionEstacionEntity,
        ],
        // Solo en desarrollo crea las tablas automáticamente. En producción, migraciones.
        synchronize: process.env.NODE_ENV !== 'production',
      }),
    }),
    TypeOrmModule.forFeature([
      PlanEntity,
      GestorEntity,
      EstacionEntity,
      CodigoActivacionEntity,
      OcupacionEstacionEntity,
    ]),
  ],
  controllers: [
    PlanesController,
    GestoresController,
    SesionController,
    EstacionesController,
    CodigosActivacionController,
    BicicletasProxyController,
    BicicletasEventosController,
    CodigosActivacionInternoController,
  ],
  providers: [
    CodigosActivacionService,
    { provide: CodigoActivacionRepository, useClass: CodigoActivacionRepositoryTypeOrm },
    PlanesService,
    EstacionesService,
    GestoresService,
    { provide: PlanRepository, useClass: PlanRepositoryTypeOrm },
    { provide: GestorRepository, useClass: GestorRepositoryTypeOrm },
    { provide: EstacionRepository, useClass: EstacionRepositoryTypeOrm },
    { provide: Cifrador, useClass: CifradorBcrypt },
    { provide: Correo, useClass: CorreoSmtp },
    SesionService,
    SesionGuard,
    { provide: Tokens, useClass: TokensJwt },
    { provide: ControlIntentos, useFactory: () => new ControlIntentos() },
    {
      provide: EventosEstacionPort,
      useClass: EventosEstacionRabbitMQ,
    },
    {
      provide: OcupacionEstacionRepository,
      useClass: OcupacionEstacionRepositoryTypeOrm,
    },
    ServicioInternoGuard,
  ],
})
export class AppModule {}

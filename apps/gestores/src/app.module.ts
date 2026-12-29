import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BicicletasModule } from './bicicletas/bicicletas.module';
import { CodigosActivacionModule } from './codigos-activacion/codigos-activacion.module';
import { CodigoActivacionEntity } from './codigos-activacion/infrastructure/persistence/codigo-activacion.entity';
import { EstacionesModule } from './estaciones/estaciones.module';
import { EstacionEntity } from './estaciones/infrastructure/persistence/estacion.entity';
import { GestoresModule } from './gestores/gestores.module';
import { GestorEntity } from './gestores/infrastructure/persistence/gestor.entity';
import { PlanEntity } from './gestores/infrastructure/persistence/plan.entity';
import { SesionModule } from './sesion/sesion.module';

@Module({
  imports: [
    BicicletasModule,
    TypeOrmModule.forRootAsync({
      useFactory: () => ({
        type: 'postgres',
        host: process.env.POSTGRES_HOST ?? '127.0.0.1',
        port: Number(process.env.POSTGRES_PORT ?? 5433),
        database: process.env.POSTGRES_DB,
        username: process.env.POSTGRES_USER,
        password: process.env.POSTGRES_PASSWORD,
        schema: process.env.POSTGRES_SCHEMA,
        entities: [PlanEntity, GestorEntity, EstacionEntity, CodigoActivacionEntity],
        // Solo en desarrollo crea las tablas automáticamente. En producción, migraciones.
        synchronize: process.env.NODE_ENV !== 'production',
      }),
    }),
    GestoresModule,
    SesionModule,
    EstacionesModule,
    CodigosActivacionModule,
  ],
})
export class AppModule {}

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PlanesService } from './application/planes.service';
import { PlanRepository } from './domain/plan.repository';
import { PlanEntity } from './infrastructure/plan.entity';
import { PlanRepositoryTypeOrm } from './infrastructure/plan.repository.typeorm';
import { PlanesController } from './infrastructure/planes.controller';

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
        entities: [PlanEntity],
        // Solo en desarrollo crea las tablas automáticamente. En producción, migraciones.
        synchronize: process.env.NODE_ENV !== 'production',
      }),
    }),
    TypeOrmModule.forFeature([PlanEntity]),
  ],
  controllers: [PlanesController],
  providers: [PlanesService, { provide: PlanRepository, useClass: PlanRepositoryTypeOrm }],
})
export class AppModule {}

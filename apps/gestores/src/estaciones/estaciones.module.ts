import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GestoresModule } from '../gestores/gestores.module';
import { SesionModule } from '../sesion/sesion.module';
import { EstacionesService } from './application/services/estaciones.service';
import { EstacionRepository } from './domain/repositories/estacion.repository';
import { EstacionEntity } from './infrastructure/persistence/estacion.entity';
import { EstacionRepositoryTypeOrm } from './infrastructure/persistence/estacion.repository.typeorm';
import { EstacionesController } from './presentation/controllers/estaciones.controller';

@Module({
  imports: [TypeOrmModule.forFeature([EstacionEntity]), GestoresModule, SesionModule],
  controllers: [EstacionesController],
  providers: [
    EstacionesService,
    { provide: EstacionRepository, useClass: EstacionRepositoryTypeOrm },
  ],
})
export class EstacionesModule {}

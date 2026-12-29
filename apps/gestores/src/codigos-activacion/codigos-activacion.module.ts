import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SesionModule } from '../sesion/sesion.module';
import { CodigosActivacionService } from './application/services/codigos-activacion.service';
import { CodigoActivacionRepository } from './domain/repositories/codigo-activacion.repository';
import { CodigoActivacionEntity } from './infrastructure/persistence/codigo-activacion.entity';
import { CodigoActivacionRepositoryTypeOrm } from './infrastructure/persistence/codigo-activacion.repository.typeorm';
import { CodigosActivacionInternoController } from './presentation/controllers/codigos-activacion-interno.controller';
import { CodigosActivacionController } from './presentation/controllers/codigos-activacion.controller';
import { ServicioInternoGuard } from './presentation/guards/servicio-interno.guard';

@Module({
  imports: [TypeOrmModule.forFeature([CodigoActivacionEntity]), SesionModule],
  controllers: [CodigosActivacionController, CodigosActivacionInternoController],
  providers: [
    CodigosActivacionService,
    ServicioInternoGuard,
    { provide: CodigoActivacionRepository, useClass: CodigoActivacionRepositoryTypeOrm },
  ],
})
export class CodigosActivacionModule {}

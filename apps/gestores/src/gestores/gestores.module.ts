import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Cifrador } from '../sesion/domain/ports/cifrador';
import { CifradorBcrypt } from '../sesion/infrastructure/adapters/cifrador.bcrypt';
import { GestoresService } from './application/services/gestores.service';
import { PlanesService } from './application/services/planes.service';
import { Correo } from './domain/ports/correo';
import { GestorRepository } from './domain/repositories/gestor.repository';
import { PlanRepository } from './domain/repositories/plan.repository';
import { CorreoSmtp } from './infrastructure/adapters/correo.smtp';
import { GestorEntity } from './infrastructure/persistence/gestor.entity';
import { GestorRepositoryTypeOrm } from './infrastructure/persistence/gestor.repository.typeorm';
import { PlanEntity } from './infrastructure/persistence/plan.entity';
import { PlanRepositoryTypeOrm } from './infrastructure/persistence/plan.repository.typeorm';
import { GestoresController } from './presentation/controllers/gestores.controller';
import { PlanesController } from './presentation/controllers/planes.controller';

@Module({
  imports: [TypeOrmModule.forFeature([PlanEntity, GestorEntity])],
  controllers: [PlanesController, GestoresController],
  providers: [
    PlanesService,
    GestoresService,
    { provide: PlanRepository, useClass: PlanRepositoryTypeOrm },
    { provide: GestorRepository, useClass: GestorRepositoryTypeOrm },
    { provide: Cifrador, useClass: CifradorBcrypt },
    { provide: Correo, useClass: CorreoSmtp },
  ],
  exports: [GestoresService, GestorRepository, PlanRepository],
})
export class GestoresModule {}

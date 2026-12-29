import { Module } from '@nestjs/common';
import { BicicletasService } from './application/services/bicicletas.service';
import { BicicletaRepository } from './domain/repositories/bicicleta.repository';
import { Tokens } from '../sesion/domain/ports/tokens';
import { BicicletaRepositoryMongo } from './infrastructure/persistence/bicicleta.repository.mongo';
import { BicicletasController } from './presentation/controllers/bicicletas.controller';
import { ConexionMongo } from '../shared/config/conexion.mongo';
import { SesionGuard } from '../sesion/presentation/guards/sesion.guard';
import { TokensJwt } from '../sesion/infrastructure/adapters/tokens.jwt';

// Las bicicletas viven en MongoDB; el resto del servicio, en PostgreSQL.
@Module({
  controllers: [BicicletasController],
  providers: [
    BicicletasService,
    ConexionMongo,
    SesionGuard,
    { provide: Tokens, useClass: TokensJwt },
    { provide: BicicletaRepository, useClass: BicicletaRepositoryMongo },
  ],
})
export class BicicletasModule {}

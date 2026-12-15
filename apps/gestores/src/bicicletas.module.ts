import { Module } from '@nestjs/common';
import { BicicletasService } from './application/bicicletas.service';
import { BicicletaRepository } from './domain/bicicleta.repository';
import { Tokens } from './domain/tokens';
import { BicicletaRepositoryMongo } from './infrastructure/bicicleta.repository.mongo';
import { BicicletasController } from './infrastructure/bicicletas.controller';
import { ConexionMongo } from './infrastructure/conexion.mongo';
import { SesionGuard } from './infrastructure/sesion.guard';
import { TokensJwt } from './infrastructure/tokens.jwt';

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

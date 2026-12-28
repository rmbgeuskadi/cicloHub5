import { Module } from '@nestjs/common';
import { Tokens, TokensJwt, SesionGuard } from '@app/comun';
import { BicicletasService } from './application/bicicletas.service';
import { BicicletaRepository } from './domain/bicicleta.repository';
import { BicicletaRepositoryMongo } from './infrastructure/bicicleta.repository.mongo';
import { BicicletasController } from './infrastructure/bicicletas.controller';
import { ConexionMongo } from './infrastructure/conexion.mongo';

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

import { Module } from '@nestjs/common';
import { Tokens, TokensJwt, SesionGuard } from '@app/comun';
import { BicicletasService } from './application/bicicletas.service';
import { BicicletaRepository } from './domain/bicicleta.repository';
import { BicicletaRepositoryMongo } from './infrastructure/bicicleta.repository.mongo';
import { BicicletasController } from './infrastructure/bicicletas.controller';
import { ConexionMongo } from './infrastructure/conexion.mongo';
import { AsignarBicicletaService } from './application/asignar-bicicleta.service';
import { EstacionesProyeccionMongo } from './infrastructure/estaciones.proyeccion.mongo';
import { EstacionesPort } from './domain/estaciones.port';
import { EstacionesEventosController } from './infrastructure/estaciones.eventos.controller';
import { EventosBicicletaPort } from './domain/eventos-bicicleta.port';
import { EventosBicicletaRabbitMQ } from './infrastructure/eventos-bicicleta.rabbitmq';

// Las bicicletas viven en MongoDB; el resto del servicio, en PostgreSQL.
@Module({
  controllers: [BicicletasController, EstacionesEventosController],
  providers: [
    BicicletasService,
    ConexionMongo,
    SesionGuard,
    { provide: Tokens, useClass: TokensJwt },
    { provide: BicicletaRepository, useClass: BicicletaRepositoryMongo },
    AsignarBicicletaService,
    EstacionesProyeccionMongo,
    {
      provide: EstacionesPort,
      useExisting: EstacionesProyeccionMongo,
    },
    {
      provide: EventosBicicletaPort,
      useClass: EventosBicicletaRabbitMQ,
    },
  ],
})
export class BicicletasModule {}

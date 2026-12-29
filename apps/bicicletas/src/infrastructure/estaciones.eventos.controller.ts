import { Controller, Logger } from '@nestjs/common';
import { Ctx, EventPattern, Payload, RmqContext } from '@nestjs/microservices';

import { ESTACION_REGISTRADA, EventoEstacionRegistrada } from '@app/comun';

import { EstacionesProyeccionMongo } from './estaciones.proyeccion.mongo';

@Controller()
export class EstacionesEventosController {
  private readonly logger = new Logger(EstacionesEventosController.name);

  constructor(private readonly estaciones: EstacionesProyeccionMongo) {}

  @EventPattern(ESTACION_REGISTRADA)
  async recibirEstacion(
    @Payload() evento: EventoEstacionRegistrada,
    @Ctx() contexto: RmqContext,
  ): Promise<void> {
    const canal = contexto.getChannelRef();
    const mensaje = contexto.getMessage();

    try {
      await this.estaciones.guardarEstacion(evento);

      canal.ack(mensaje);
    } catch (error) {
      this.logger.error('No se ha podido guardar la estación', error);

      canal.nack(mensaje, false, true);
    }
  }
}

import { Controller, Logger } from '@nestjs/common';
import { Ctx, EventPattern, Payload, RmqContext } from '@nestjs/microservices';

import { BICICLETA_ASIGNADA, EventoBicicletaAsignada } from '@app/comun';

import { OcupacionEstacionRepository } from '../domain/ocupacion-estacion.repository';

@Controller()
export class BicicletasEventosController {
  private readonly logger = new Logger(BicicletasEventosController.name);

  constructor(private readonly ocupaciones: OcupacionEstacionRepository) {}

  @EventPattern(BICICLETA_ASIGNADA)
  async recibirAsignacion(
    @Payload() evento: EventoBicicletaAsignada,
    @Ctx() contexto: RmqContext,
  ): Promise<void> {
    const canal = contexto.getChannelRef();
    const mensaje = contexto.getMessage();

    try {
      await this.ocupaciones.guardar({
        bicicletaId: evento.bicicletaId,
        gestorId: evento.gestorId,
        estacionId: evento.ubicacionActual.estacionId,
        anclaje: evento.ubicacionActual.anclaje,
        fecha: new Date(evento.fecha),
      });

      canal.ack(mensaje);
    } catch (error) {
      this.logger.error('No se ha podido actualizar la ocupación', error);

      canal.nack(mensaje, false, true);
    }
  }
}

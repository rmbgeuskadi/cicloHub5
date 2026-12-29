import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ClientProxy, ClientProxyFactory, Transport } from '@nestjs/microservices';
import { lastValueFrom } from 'rxjs';

import {
  BICICLETA_ASIGNADA,
  COLA_GESTORES,
  EventoBicicletaAsignada,
  uriRabbitMQ,
} from '@app/comun';

import { EventoAsignacionEstacion, UbicacionBicicleta } from '../domain/bicicleta';

import { EventosBicicletaPort } from '../domain/eventos-bicicleta.port';

@Injectable()
export class EventosBicicletaRabbitMQ extends EventosBicicletaPort implements OnModuleDestroy {
  private cliente?: ClientProxy;

  private obtenerCliente(): ClientProxy {
    this.cliente ??= ClientProxyFactory.create({
      transport: Transport.RMQ,
      options: {
        urls: [uriRabbitMQ()],
        queue: COLA_GESTORES,
        queueOptions: {
          durable: true,
        },
        persistent: true,
      },
    });

    return this.cliente;
  }

  async publicarAsignacion(
    bicicletaId: string,
    gestorId: string,
    ubicacionAnterior: UbicacionBicicleta | null,
    evento: EventoAsignacionEstacion,
  ): Promise<void> {
    const mensaje: EventoBicicletaAsignada = {
      bicicletaId,
      gestorId,
      ubicacionAnterior,
      ubicacionActual: evento.ubicacion,
      fecha: evento.fecha.toISOString(),
    };

    await lastValueFrom(this.obtenerCliente().emit(BICICLETA_ASIGNADA, mensaje));
  }

  async onModuleDestroy(): Promise<void> {
    await this.cliente?.close();
  }
}

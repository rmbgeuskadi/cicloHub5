import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ClientProxy, ClientProxyFactory, Transport } from '@nestjs/microservices';
import { lastValueFrom } from 'rxjs';

import {
  COLA_BICICLETAS,
  ESTACION_REGISTRADA,
  EventoEstacionRegistrada,
  uriRabbitMQ,
} from '@app/comun';

import { Estacion } from '../domain/estacion';
import { EventosEstacionPort } from '../domain/eventos-estacion.port';

@Injectable()
export class EventosEstacionRabbitMQ extends EventosEstacionPort implements OnModuleDestroy {
  private cliente?: ClientProxy;

  private obtenerCliente(): ClientProxy {
    this.cliente ??= ClientProxyFactory.create({
      transport: Transport.RMQ,
      options: {
        urls: [uriRabbitMQ()],
        queue: COLA_BICICLETAS,
        queueOptions: {
          durable: true,
        },
        persistent: true,
      },
    });

    return this.cliente;
  }

  async publicarRegistro(estacion: Estacion): Promise<void> {
    const evento: EventoEstacionRegistrada = {
      estacionId: estacion.id,
      gestorId: estacion.gestorId,
      capacidad: estacion.capacidad,
    };

    await lastValueFrom(this.obtenerCliente().emit(ESTACION_REGISTRADA, evento));
  }

  async onModuleDestroy(): Promise<void> {
    await this.cliente?.close();
  }
}

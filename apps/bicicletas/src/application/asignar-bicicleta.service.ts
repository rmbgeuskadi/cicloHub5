import { Injectable } from '@nestjs/common';
import { DomainError, Either, conflicto, left, noEncontrado, right } from '@app/comun';

import { Bicicleta, asignarAEstacion } from '../domain/bicicleta';

import { BicicletaRepository } from '../domain/bicicleta.repository';
import { EstacionesPort } from '../domain/estaciones.port';
import { EventosBicicletaPort } from '../domain/eventos-bicicleta.port';

@Injectable()
export class AsignarBicicletaService {
  constructor(
    private readonly bicicletas: BicicletaRepository,
    private readonly estaciones: EstacionesPort,
    private readonly eventos: EventosBicicletaPort,
  ) {}

  async asignar(
    gestorId: string,
    bicicletaId: string,
    estacionId: string,
  ): Promise<Either<DomainError, Bicicleta>> {
    const bicicleta = await this.bicicletas.buscarPorId(gestorId, bicicletaId);

    if (!bicicleta) {
      return left(noEncontrado('Bicicleta no encontrada'));
    }

    const estacion = await this.estaciones.buscarPorId(gestorId, estacionId);

    if (!estacion) {
      return left(noEncontrado('Estación no encontrada'));
    }

    const ocupados = await this.bicicletas.anclajesOcupados(gestorId, estacionId);

    const asignacion = asignarAEstacion(bicicleta, estacion, ocupados);

    if (asignacion.isLeft()) {
      return left(asignacion.value);
    }

    const bicicletaActualizada = asignacion.value;

    if (bicicletaActualizada === bicicleta) {
      return right(bicicleta);
    }

    const evento = bicicletaActualizada.historial.at(-1);

    if (!evento || evento.tipo !== 'ASIGNACION_ESTACION') {
      throw new Error('No se ha generado el evento de asignación');
    }

    const ubicacionAnterior = bicicleta.ubicacionActual;

    const guardada = await this.bicicletas.guardarAsignacion(bicicleta, evento);

    if (!guardada) {
      return left(conflicto('No se ha podido completar la asignación'));
    }

    await this.eventos.publicarAsignacion(
      bicicleta.id,
      bicicleta.gestorId,
      ubicacionAnterior,
      evento,
    );

    return right(bicicletaActualizada);
  }
}

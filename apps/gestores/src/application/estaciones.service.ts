import { conflicto, DomainError, Either, left, noEncontrado, right } from '@app/comun';
import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { DatosEstacion, Estacion, validarEstacion } from '../domain/estacion';
import { EstacionRepository } from '../domain/estacion.repository';
import { PlanRepository } from '../domain/plan.repository';
import { EventosEstacionPort } from '../domain/eventos-estacion.port';

@Injectable()
export class EstacionesService {
  constructor(
    private readonly estaciones: EstacionRepository,
    private readonly planes: PlanRepository,
    private readonly eventos: EventosEstacionPort,
  ) {}

  async registrar(
    gestorId: string,
    datos: Partial<Record<keyof DatosEstacion, unknown>>,
  ): Promise<Either<DomainError, Estacion>> {
    const plan = await this.planes.buscarBasico();

    if (!plan) return left(noEncontrado('Antes hay que definir el Plan Básico'));

    const validados = validarEstacion(datos, plan.maxAnclajesPorEstacion);
    if (validados.isLeft()) return left(validados.value);

    const estacion: Estacion = { id: randomUUID(), gestorId, ...validados.value };
    if (!(await this.estaciones.crear(estacion))) {
      return left(conflicto('Ya tienes una estación con ese nombre'));
    }

    await this.eventos.publicarRegistro(estacion);

    return right(estacion);
  }

  listar(gestorId: string): Promise<Estacion[]> {
    return this.estaciones.listarDe(gestorId);
  }
}

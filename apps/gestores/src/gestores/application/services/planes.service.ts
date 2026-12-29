import { DomainError, Either, left, noEncontrado, right } from '@app/comun';
import { Injectable } from '@nestjs/common';
import { LimitesPlan, Plan } from '../../domain/entities/plan';
import { PlanRepository } from '../../domain/repositories/plan.repository';

@Injectable()
export class PlanesService {
  constructor(private readonly planes: PlanRepository) {}

  async definirBasico(limites: Partial<LimitesPlan>): Promise<Either<DomainError, Plan>> {
    const plan = Plan.definirBasico(limites);
    if (plan.isRight()) {
      await this.planes.guardar(plan.value);
    }
    return plan;
  }

  async consultarBasico(): Promise<Either<DomainError, Plan>> {
    const plan = await this.planes.buscarBasico();
    return plan ? right(plan) : left(noEncontrado('El Plan Básico todavía no está definido'));
  }
}

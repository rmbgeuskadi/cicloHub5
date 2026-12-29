import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Plan } from '../../domain/entities/plan';
import { PlanRepository } from '../../domain/repositories/plan.repository';
import { PlanEntity } from './plan.entity';

@Injectable()
export class PlanRepositoryTypeOrm extends PlanRepository {
  constructor(@InjectRepository(PlanEntity) private readonly repo: Repository<PlanEntity>) {
    super();
  }

  async guardar(plan: Plan): Promise<void> {
    await this.repo.save({ ...plan });
  }

  async buscarBasico(): Promise<Plan | null> {
    const fila = await this.repo.findOneBy({ id: 'BASICO' });
    if (!fila) return null;
    const plan = Plan.definirBasico(fila);
    if (plan.isLeft()) throw new Error(`Plan guardado no válido: ${plan.value.mensaje}`);
    return plan.value;
  }
}

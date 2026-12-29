import { Plan } from '../entities/plan';

// Puerto de persistencia: la infraestructura decide cómo se guarda.
export abstract class PlanRepository {
  abstract guardar(plan: Plan): Promise<void>;
  abstract buscarBasico(): Promise<Plan | null>;
}

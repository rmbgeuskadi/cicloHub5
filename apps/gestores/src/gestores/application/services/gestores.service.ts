import { conflicto, DomainError, Either, left, noEncontrado, right, validacion } from '@app/comun';
import { Injectable, Logger } from '@nestjs/common';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { Cifrador } from '../../../sesion/domain/ports/cifrador';
import { Correo } from '../../domain/ports/correo';
import { DatosAlta, Gestor, validarAlta, validarPassword } from '../../domain/entities/gestor';
import { GestorRepository } from '../../domain/repositories/gestor.repository';
import { Plan } from '../../domain/entities/plan';
import { PlanRepository } from '../../domain/repositories/plan.repository';

export interface GestorConLimites {
  gestor: Gestor;
  plan: Plan;
}

const SIN_PLAN = 'Antes hay que definir el Plan Básico';
const VIGENCIA_MS = 24 * 60 * 60 * 1000;

// Del enlace solo se guarda el resumen: quien lea la base de datos no puede usarlo.
const resumir = (token: string) => createHash('sha256').update(token).digest('hex');

@Injectable()
export class GestoresService {
  private readonly logger = new Logger(GestoresService.name);

  constructor(
    private readonly gestores: GestorRepository,
    private readonly planes: PlanRepository,
    private readonly cifrador: Cifrador,
    private readonly correo: Correo,
  ) {}

  async darDeAlta(
    datos: Partial<DatosAlta>,
  ): Promise<Either<DomainError, GestorConLimites & { correoEnviado: boolean }>> {
    const validados = validarAlta(datos);
    if (validados.isLeft()) return left(validados.value);

    const plan = await this.planes.buscarBasico();
    if (!plan) return left(noEncontrado(SIN_PLAN));

    const token = randomBytes(32).toString('base64url');
    const gestor: Gestor = {
      id: randomUUID(),
      ...validados.value,
      plan: 'BASICO',
      passwordHash: null,
      invitacionHash: resumir(token),
      invitacionCaduca: new Date(Date.now() + VIGENCIA_MS),
    };
    if (!(await this.gestores.crear(gestor))) {
      return left(conflicto('Ya existe un gestor con ese NIF/CIF o email'));
    }
    return right({ gestor, plan, correoEnviado: await this.invitar(gestor, token) });
  }

  async crearPassword(token: unknown, password: unknown): Promise<Either<DomainError, true>> {
    const validada = validarPassword(password);
    if (validada.isLeft()) return left(validada.value);

    const hash = await this.cifrador.cifrar(validada.value);
    const activado =
      typeof token === 'string' && (await this.gestores.activar(resumir(token), hash));
    return activado
      ? right(true as const)
      : left(validacion('El enlace no es válido o ha caducado'));
  }

  async consultar(id: string): Promise<Either<DomainError, GestorConLimites>> {
    const gestor = await this.gestores.buscar(id);
    if (!gestor) return left(noEncontrado('No existe ese gestor'));
    const plan = await this.planes.buscarBasico();
    return plan ? right({ gestor, plan }) : left(noEncontrado(SIN_PLAN));
  }

  listar(): Promise<Gestor[]> {
    return this.gestores.listar();
  }

  // Si el correo falla, el alta se mantiene y se avisa a quien la hace.
  private async invitar({ email, nombre }: Gestor, token: string): Promise<boolean> {
    // El token va tras la almohadilla para que no quede en los registros del servidor.
    const base = process.env.GESTORES_URL ?? 'http://localhost:3003';
    try {
      await this.correo.enviarInvitacion(email, nombre, `${base}/crear-password.html#${token}`);
      return true;
    } catch (error) {
      this.logger.error(`No se ha podido enviar la invitación: ${String(error)}`);
      return false;
    }
  }
}

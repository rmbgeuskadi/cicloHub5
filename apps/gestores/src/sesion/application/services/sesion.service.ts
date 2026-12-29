import { demasiadosIntentos, DomainError, Either, left, noAutorizado, right } from '@app/comun';
import { Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Cifrador } from '../../domain/ports/cifrador';
import { ControlIntentos } from '../../domain/entities/control-intentos';
import { Gestor } from '../../../gestores/domain/entities/gestor';
import { GestorRepository } from '../../../gestores/domain/repositories/gestor.repository';
import { Tokens } from '../../domain/ports/tokens';

// El mismo mensaje en todos los casos, para no revelar qué correos existen.
const NO_VALIDAS = 'Credenciales no válidas';

@Injectable()
export class SesionService {
  private readonly logger = new Logger(SesionService.name);
  private senuelo?: Promise<string>;

  constructor(
    private readonly gestores: GestorRepository,
    private readonly cifrador: Cifrador,
    private readonly tokens: Tokens,
    private readonly intentos: ControlIntentos,
  ) {}

  async iniciar(
    email: unknown,
    password: unknown,
    origen: string,
  ): Promise<Either<DomainError, { gestor: Gestor; token: string }>> {
    const correo = typeof email === 'string' ? email.trim().toLowerCase() : '';
    // bcrypt ignora lo que pase de 72 bytes.
    if (!correo || typeof password !== 'string' || !password || Buffer.byteLength(password) > 72) {
      return left(noAutorizado(NO_VALIDAS));
    }

    const clave = `${origen}|${correo}`;
    if (!this.intentos.permitir(clave)) {
      return left(demasiadosIntentos('Demasiados intentos. Prueba más tarde'));
    }

    const gestor = await this.gestores.buscarPorEmail(correo);
    // Si no existe se compara igualmente, para que la respuesta tarde lo mismo.
    this.senuelo ??= this.cifrador.cifrar(randomUUID());
    const hash = gestor?.passwordHash ?? (await this.senuelo);
    const coincide = await this.cifrador.comparar(password, hash);

    if (!gestor?.passwordHash || !coincide) {
      this.logger.warn(`Inicio de sesión fallido desde ${origen}`);
      return left(noAutorizado(NO_VALIDAS));
    }
    this.intentos.olvidar(clave);
    return right({ gestor, token: await this.tokens.emitir(gestor.id) });
  }
}

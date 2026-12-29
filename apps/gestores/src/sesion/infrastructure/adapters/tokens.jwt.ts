import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Tokens } from '../../domain/ports/tokens';

export const DURACION_SESION_S = 60 * 60;

@Injectable()
export class TokensJwt extends Tokens {
  private readonly jwt = new JwtService({ secret: secreto() });

  emitir(gestorId: string): Promise<string> {
    return this.jwt.signAsync(
      { sub: gestorId },
      { algorithm: 'HS256', expiresIn: DURACION_SESION_S },
    );
  }

  async leer(token: string): Promise<string | null> {
    try {
      const datos = await this.jwt.verifyAsync<{ sub?: string }>(token, { algorithms: ['HS256'] });
      return datos.sub ?? null;
    } catch {
      return null;
    }
  }
}

// Sin un secreto propio y largo, el servicio no arranca.
function secreto(): string {
  const valor = process.env.JWT_SECRET ?? '';
  const deEjemplo = valor.startsWith('cambia_esto') && process.env.NODE_ENV === 'production';
  if (valor.length < 32 || deEjemplo) {
    throw new Error('Define en .env un JWT_SECRET propio de al menos 32 caracteres');
  }
  return valor;
}

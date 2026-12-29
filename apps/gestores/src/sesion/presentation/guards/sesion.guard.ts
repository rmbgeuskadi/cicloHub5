import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Request } from 'express';
import { Tokens } from '../../domain/ports/tokens';

export const COOKIE_SESION = 'sesion';

export type PeticionConSesion = Request & { gestorId: string };

// Solo deja pasar con una sesión válida y anota de qué gestor es.
@Injectable()
export class SesionGuard implements CanActivate {
  constructor(private readonly tokens: Tokens) {}

  async canActivate(contexto: ExecutionContext): Promise<boolean> {
    const peticion = contexto.switchToHttp().getRequest<PeticionConSesion>();
    const token = leerCookie(peticion.headers.cookie, COOKIE_SESION);
    const gestorId = token ? await this.tokens.leer(token) : null;
    if (!gestorId) throw new UnauthorizedException('Inicia sesión');
    peticion.gestorId = gestorId;
    return true;
  }
}

function leerCookie(cabecera: string | undefined, nombre: string): string | undefined {
  const par = cabecera?.split(';').find((c) => c.trim().startsWith(`${nombre}=`));
  return par?.trim().slice(nombre.length + 1);
}

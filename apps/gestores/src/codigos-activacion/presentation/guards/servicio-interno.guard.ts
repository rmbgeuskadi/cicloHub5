import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { timingSafeEqual } from 'node:crypto';

@Injectable()
export class ServicioInternoGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const peticion = context.switchToHttp().getRequest();
    const token = peticion.headers['x-internal-token'];
    const esperado = process.env.INTERNAL_SERVICE_TOKEN;

    if (!esperado || typeof token !== 'string') {
      throw new UnauthorizedException();
    }

    const recibidoBuffer = Buffer.from(token);
    const esperadoBuffer = Buffer.from(esperado);

    if (
      recibidoBuffer.length !== esperadoBuffer.length ||
      !timingSafeEqual(recibidoBuffer, esperadoBuffer)
    ) {
      throw new UnauthorizedException();
    }

    return true;
  }
}

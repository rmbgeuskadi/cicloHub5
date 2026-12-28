import {
  BadGatewayException,
  Body,
  Controller,
  GatewayTimeoutException,
  Post,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';

@Controller('usuarios')
export class UsuariosController {
  @Post('registro')
  async registrar(@Body() datos: unknown, @Res() salida: Response): Promise<void> {
    const url = process.env.USUARIOS_URL ?? 'http://localhost:3004';

    let respuesta;
    let cuerpo: unknown;

    try {
      respuesta = await fetch(`${url.replace(/\/+$/, '')}/usuarios/registro`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(datos),
        signal: AbortSignal.timeout(20000),
        redirect: 'error',
      });

      cuerpo = await respuesta.json();
    } catch (error) {
      if (error instanceof Error && error.name === 'TimeoutError') {
        throw new GatewayTimeoutException('El servicio de usuarios no responde');
      }

      throw new BadGatewayException('No se ha podido comunicar con el servicio de usuarios');
    }

    if (![201, 400, 409].includes(respuesta.status)) {
      throw new BadGatewayException('Respuesta inesperada del servicio de usuarios');
    }

    salida.status(respuesta.status).json(cuerpo);
  }
}

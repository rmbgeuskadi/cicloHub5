import { BadGatewayException, Controller, Get, Post, Req, Res } from '@nestjs/common';

import type { Request, Response } from 'express';

@Controller('bicicletas')
export class BicicletasProxyController {
  @Get()
  listar(@Req() peticion: Request, @Res() respuesta: Response) {
    return this.reenviar(peticion, respuesta);
  }

  @Post()
  registrar(@Req() peticion: Request, @Res() respuesta: Response) {
    return this.reenviar(peticion, respuesta);
  }

  private async reenviar(peticion: Request, respuesta: Response): Promise<void> {
    const url = process.env.BICICLETAS_URL ?? 'http://localhost:3005';

    const headers: Record<string, string> = {};

    if (peticion.headers.cookie) {
      headers.cookie = peticion.headers.cookie;
    }

    if (peticion.method === 'POST') {
      headers['Content-Type'] = 'application/json';
    }

    try {
      const resultado = await fetch(`${url}/bicicletas`, {
        method: peticion.method,
        headers,
        body: peticion.method === 'POST' ? JSON.stringify(peticion.body) : undefined,
      });

      const tipoContenido = resultado.headers.get('content-type');

      if (tipoContenido) {
        respuesta.setHeader('Content-Type', tipoContenido);
      }

      respuesta.status(resultado.status).send(await resultado.text());
    } catch {
      throw new BadGatewayException('No se ha podido contactar con el microservicio de bicicletas');
    }
  }
}

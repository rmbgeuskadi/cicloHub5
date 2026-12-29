import { aHttp } from '@app/comun';
import { Body, Controller, Get, HttpCode, Ip, Post, Req, Res, UseGuards } from '@nestjs/common';
import { Response } from 'express';
import { GestoresService } from '../../../gestores/application/services/gestores.service';
import { SesionService } from '../../application/services/sesion.service';
import { COOKIE_SESION, PeticionConSesion, SesionGuard } from '../guards/sesion.guard';
import { DURACION_SESION_S } from '../../infrastructure/adapters/tokens.jwt';

@Controller('sesion')
export class SesionController {
  constructor(
    private readonly sesiones: SesionService,
    private readonly gestores: GestoresService,
  ) {}

  @Post()
  @HttpCode(200)
  async iniciar(
    @Ip() origen: string,
    @Res({ passthrough: true }) respuesta: Response,
    @Body() datos?: { email?: unknown; password?: unknown },
  ) {
    const resultado = await this.sesiones.iniciar(datos?.email, datos?.password, origen);
    if (resultado.isLeft()) throw aHttp(resultado.value);

    const { gestor, token } = resultado.value;
    // La cookie no es accesible desde JavaScript ni se envía desde otros sitios.
    respuesta.cookie(COOKIE_SESION, token, {
      httpOnly: true,
      sameSite: 'strict',
      secure: process.env.NODE_ENV === 'production',
      maxAge: DURACION_SESION_S * 1000,
    });
    return { id: gestor.id, nombre: gestor.nombre };
  }

  // Datos del gestor de la sesión: el identificador sale del token, nunca de la petición.
  @Get()
  @UseGuards(SesionGuard)
  async actual(@Req() peticion: PeticionConSesion) {
    const resultado = await this.gestores.consultar(peticion.gestorId);
    if (resultado.isLeft()) throw aHttp(resultado.value);

    const { gestor, plan } = resultado.value;
    const { id, nombre, nif, email } = gestor;
    const { maxEstaciones, maxBicicletas, maxAnclajesPorEstacion } = plan;
    return {
      id,
      nombre,
      nif,
      email,
      plan: gestor.plan,
      limites: { maxEstaciones, maxBicicletas, maxAnclajesPorEstacion },
    };
  }
}

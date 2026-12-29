import { aHttp } from '@app/comun';
import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { EstacionesService } from '../../application/services/estaciones.service';
import { DatosEstacion } from '../../domain/entities/estacion';
import { PeticionConSesion, SesionGuard } from '../../../sesion/presentation/guards/sesion.guard';

// El gestor sale siempre de la sesión: nadie puede registrar ni ver estaciones de otro.
@Controller('estaciones')
@UseGuards(SesionGuard)
export class EstacionesController {
  constructor(private readonly estaciones: EstacionesService) {}

  @Post()
  async registrar(
    @Req() peticion: PeticionConSesion,
    @Body() datos?: Partial<Record<keyof DatosEstacion, unknown>>,
  ) {
    const resultado = await this.estaciones.registrar(peticion.gestorId, datos ?? {});
    if (resultado.isLeft()) throw aHttp(resultado.value);
    return resultado.value;
  }

  @Get()
  listar(@Req() peticion: PeticionConSesion) {
    return this.estaciones.listar(peticion.gestorId);
  }
}

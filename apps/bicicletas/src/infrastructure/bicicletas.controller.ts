import { PeticionConSesion, SesionGuard, aHttp, validacion } from '@app/comun';
import { Body, Controller, Get, Post, Req, UseGuards, Param, HttpCode } from '@nestjs/common';
import { BicicletasService } from '../application/bicicletas.service';
import { DatosBicicleta } from '../domain/bicicleta';
import { AsignarBicicletaService } from '../application/asignar-bicicleta.service';

// El gestor sale siempre de la sesión: nadie puede registrar ni ver bicicletas de otro.
@Controller('bicicletas')
@UseGuards(SesionGuard)
export class BicicletasController {
  constructor(
    private readonly bicicletas: BicicletasService,
    private readonly asignaciones: AsignarBicicletaService,
  ) {}

  @Post()
  async registrar(
    @Req() peticion: PeticionConSesion,
    @Body() datos?: Partial<Record<keyof DatosBicicleta, unknown>>,
  ) {
    const resultado = await this.bicicletas.registrar(peticion.gestorId, datos ?? {});
    if (resultado.isLeft()) throw aHttp(resultado.value);
    return resultado.value;
  }

  @Get()
  listar(@Req() peticion: PeticionConSesion) {
    return this.bicicletas.listar(peticion.gestorId);
  }

  @Post(':id/asignacion')
  @HttpCode(200)
  async asignar(
    @Req() peticion: PeticionConSesion,
    @Param('id') bicicletaId: string,
    @Body() datos: { estacionId?: unknown },
  ) {
    if (typeof datos?.estacionId !== 'string' || !datos.estacionId.trim()) {
      throw aHttp(validacion('Debe indicar una estación'));
    }

    const resultado = await this.asignaciones.asignar(
      peticion.gestorId,
      bicicletaId,
      datos.estacionId.trim(),
    );

    if (resultado.isLeft()) {
      throw aHttp(resultado.value);
    }

    return resultado.value;
  }
}

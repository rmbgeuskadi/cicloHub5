import { aHttp } from '@app/comun';
import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { BicicletasService } from '../../application/services/bicicletas.service';
import { DatosBicicleta } from '../../domain/entities/bicicleta';
import { PeticionConSesion, SesionGuard } from '../../../sesion/presentation/guards/sesion.guard';

// El gestor sale siempre de la sesión: nadie puede registrar ni ver bicicletas de otro.
@Controller('bicicletas')
@UseGuards(SesionGuard)
export class BicicletasController {
  constructor(private readonly bicicletas: BicicletasService) {}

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
}

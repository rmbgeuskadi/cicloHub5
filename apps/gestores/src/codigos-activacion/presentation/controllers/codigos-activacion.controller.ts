import { aHttp } from '@app/comun';
import { Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { CodigosActivacionService } from '../../application/services/codigos-activacion.service';
import { PeticionConSesion, SesionGuard } from '../../../sesion/presentation/guards/sesion.guard';

// El gestor sale siempre de la sesión: nadie puede generar ni ver códigos de otro.
@Controller('codigos-activacion')
@UseGuards(SesionGuard)
export class CodigosActivacionController {
  constructor(private readonly codigos: CodigosActivacionService) {}

  @Post()
  async generar(@Req() peticion: PeticionConSesion) {
    const resultado = await this.codigos.generar(peticion.gestorId);
    if (resultado.isLeft()) throw aHttp(resultado.value);
    return resultado.value;
  }

  @Get()
  listar(@Req() peticion: PeticionConSesion) {
    return this.codigos.listar(peticion.gestorId);
  }
}

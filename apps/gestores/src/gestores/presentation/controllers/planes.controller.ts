import { aHttp } from '@app/comun';
import { Body, Controller, Get, Put } from '@nestjs/common';
import { PlanesService } from '../../application/services/planes.service';
import { LimitesPlan } from '../../domain/entities/plan';

// Sin login todavía: cualquiera puede llamar. Se restringirá al administrador más adelante.
@Controller('planes/basico')
export class PlanesController {
  constructor(private readonly planes: PlanesService) {}

  @Put()
  async definir(@Body() limites?: Partial<LimitesPlan>) {
    const resultado = await this.planes.definirBasico(limites ?? {});
    if (resultado.isLeft()) throw aHttp(resultado.value);
    return resultado.value;
  }

  @Get()
  async consultar() {
    const resultado = await this.planes.consultarBasico();
    if (resultado.isLeft()) throw aHttp(resultado.value);
    return resultado.value;
  }
}

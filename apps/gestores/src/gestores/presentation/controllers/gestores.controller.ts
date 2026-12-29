import { aHttp } from '@app/comun';
import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { GestorConLimites, GestoresService } from '../../application/services/gestores.service';
import { DatosAlta, Gestor } from '../../domain/entities/gestor';

// Sin login todavía: cualquiera puede llamar. Se restringirá al administrador más adelante.
@Controller('gestores')
export class GestoresController {
  constructor(private readonly gestores: GestoresService) {}

  @Post()
  async darDeAlta(@Body() datos?: Partial<DatosAlta>) {
    const resultado = await this.gestores.darDeAlta(datos ?? {});
    if (resultado.isLeft()) throw aHttp(resultado.value);
    return { ...conLimites(resultado.value), correoEnviado: resultado.value.correoEnviado };
  }

  // El gestor crea su contraseña con el token recibido por correo.
  @Post('password')
  @HttpCode(204)
  async crearPassword(@Body() datos?: { token?: string; password?: string }) {
    const resultado = await this.gestores.crearPassword(datos?.token, datos?.password);
    if (resultado.isLeft()) throw aHttp(resultado.value);
  }

  @Get()
  async listar() {
    return (await this.gestores.listar()).map(publico);
  }

  @Get(':id')
  async consultar(@Param('id', ParseUUIDPipe) id: string) {
    const resultado = await this.gestores.consultar(id);
    if (resultado.isLeft()) throw aHttp(resultado.value);
    return conLimites(resultado.value);
  }
}

// La contraseña cifrada y el token nunca salen del servicio.
function publico({ id, nombre, nif, email, plan }: Gestor) {
  return { id, nombre, nif, email, plan };
}

function conLimites({ gestor, plan }: GestorConLimites) {
  const { maxEstaciones, maxBicicletas, maxAnclajesPorEstacion } = plan;
  return {
    ...publico(gestor),
    limites: { maxEstaciones, maxBicicletas, maxAnclajesPorEstacion },
  };
}

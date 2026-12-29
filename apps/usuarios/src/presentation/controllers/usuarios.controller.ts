import { BadRequestException, Body, Controller, Post } from '@nestjs/common';
import { aHttp } from '@app/comun';

import { UsuariosService } from '../../application/services/usuarios.service';
import { DatosRegistro } from '../../domain/entities/usuario';

@Controller('usuarios')
export class UsuariosController {
  constructor(private readonly servicio: UsuariosService) {}

  @Post('registro')
  async registrar(@Body() datos: DatosRegistro) {
    if (!datos || typeof datos !== 'object' || Array.isArray(datos)) {
      throw new BadRequestException('Datos de registro no válidos');
    }

    const resultado = await this.servicio.registrar(datos);

    if (resultado.isLeft()) {
      throw aHttp(resultado.value);
    }

    return {
      id: resultado.value.id,
    };
  }
}

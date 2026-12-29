import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { aHttp, DomainError, Either } from '@app/comun';

import { CodigosActivacionService } from '../../application/services/codigos-activacion.service';
import { ServicioInternoGuard } from '../guards/servicio-interno.guard';

@Controller('interno/codigos-activacion')
@UseGuards(ServicioInternoGuard)
export class CodigosActivacionInternoController {
  constructor(private readonly servicio: CodigosActivacionService) {}

  @Post('reservar')
  @HttpCode(HttpStatus.OK)
  async reservar(
    @Body('codigo') codigo: unknown,
    @Body('usuarioId', new ParseUUIDPipe({ version: '4' }))
    usuarioId: string,
  ) {
    return this.respuesta(await this.servicio.reservar(this.validarCodigo(codigo), usuarioId));
  }

  @Post('confirmar')
  @HttpCode(HttpStatus.OK)
  async confirmar(
    @Body('codigo') codigo: unknown,
    @Body('usuarioId', new ParseUUIDPipe({ version: '4' }))
    usuarioId: string,
  ) {
    return this.respuesta(await this.servicio.confirmar(this.validarCodigo(codigo), usuarioId));
  }

  @Post('liberar')
  @HttpCode(HttpStatus.OK)
  async liberar(
    @Body('codigo') codigo: unknown,
    @Body('usuarioId', new ParseUUIDPipe({ version: '4' }))
    usuarioId: string,
  ) {
    return this.respuesta(await this.servicio.liberar(this.validarCodigo(codigo), usuarioId));
  }

  private validarCodigo(codigo: unknown): string {
    if (typeof codigo !== 'string' || !/^[A-HJKMNP-Z2-9]{10}$/.test(codigo)) {
      throw new BadRequestException('Código de activación no válido');
    }

    return codigo;
  }

  private respuesta<T>(resultado: Either<DomainError, T>): T {
    if (resultado.isLeft()) {
      throw aHttp(resultado.value);
    }

    return resultado.value;
  }
}

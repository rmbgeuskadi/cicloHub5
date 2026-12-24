import { Module } from '@nestjs/common';
import { HealthController } from './health.controller';
import { UsuariosController } from './usuarios.controller';

@Module({ controllers: [HealthController, UsuariosController] })
export class AppModule {}

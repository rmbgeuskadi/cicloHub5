import { Module } from '@nestjs/common';
import { GestoresModule } from '../gestores/gestores.module';
import { SesionService } from './application/services/sesion.service';
import { ControlIntentos } from './domain/entities/control-intentos';
import { Cifrador } from './domain/ports/cifrador';
import { Tokens } from './domain/ports/tokens';
import { CifradorBcrypt } from './infrastructure/adapters/cifrador.bcrypt';
import { TokensJwt } from './infrastructure/adapters/tokens.jwt';
import { SesionController } from './presentation/controllers/sesion.controller';
import { SesionGuard } from './presentation/guards/sesion.guard';

@Module({
  imports: [GestoresModule],
  controllers: [SesionController],
  providers: [
    SesionService,
    SesionGuard,
    { provide: Cifrador, useClass: CifradorBcrypt },
    { provide: Tokens, useClass: TokensJwt },
    { provide: ControlIntentos, useFactory: () => new ControlIntentos() },
  ],
  // Los demás módulos protegen sus rutas con SesionGuard.
  exports: [SesionGuard, Tokens],
})
export class SesionModule {}

import { Module } from '@nestjs/common';
import { BicicletasModule } from './bicicletas.module';

@Module({
  imports: [BicicletasModule],
})
export class AppModule {}

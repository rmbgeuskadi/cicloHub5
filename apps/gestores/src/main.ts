import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'node:path';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  // Pantalla provisional del plan; pasará al frontend cuando exista.
  app.useStaticAssets(join(process.cwd(), 'apps/gestores/public'));
  // Biblioteca del mapa: se sirve desde nuestro servidor, sin depender de un CDN.
  app.useStaticAssets(join(process.cwd(), 'node_modules/leaflet/dist'), {
    prefix: '/vendor/leaflet/',
  });
  app.enableShutdownHooks();
  await app.listen(Number(process.env.GESTORES_PORT ?? 3003));
}
void bootstrap();

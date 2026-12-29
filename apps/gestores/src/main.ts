import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { COLA_GESTORES, uriRabbitMQ } from '@app/comun';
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

  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.RMQ,
    options: {
      urls: [uriRabbitMQ()],
      queue: COLA_GESTORES,
      queueOptions: {
        durable: true,
      },
      noAck: false,
      prefetchCount: 1,
    },
  });

  app.enableShutdownHooks();

  await app.init();
  await app.startAllMicroservices();

  await app.listen(Number(process.env.GESTORES_PORT ?? 3003));
}
void bootstrap();

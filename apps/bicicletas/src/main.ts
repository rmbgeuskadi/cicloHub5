import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';

import { COLA_BICICLETAS, uriRabbitMQ } from '@app/comun';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.RMQ,
    options: {
      urls: [uriRabbitMQ()],
      queue: COLA_BICICLETAS,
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

  await app.listen(Number(process.env.BICICLETAS_PORT ?? 3005));
}

void bootstrap();

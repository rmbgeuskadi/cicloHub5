import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { EstacionRepository } from './domain/estacion.repository';
import { EventosEstacionPort } from './domain/eventos-estacion.port';

async function sincronizar() {
  const app = await NestFactory.createApplicationContext(AppModule);

  try {
    const repositorio = app.get(EstacionRepository);
    const eventos = app.get(EventosEstacionPort);

    const estaciones = await repositorio.listarTodas();

    for (const estacion of estaciones) {
      await eventos.publicarRegistro(estacion);
    }

    console.log(`Eventos publicados: ${estaciones.length}`);
  } finally {
    await app.close();
  }
}

void sincronizar().catch((error) => {
  console.error('Error al sincronizar las estaciones', error);
  process.exitCode = 1;
});

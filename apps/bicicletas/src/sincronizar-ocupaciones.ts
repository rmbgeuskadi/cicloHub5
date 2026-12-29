import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { BicicletaRepository } from './domain/bicicleta.repository';
import { EventosBicicletaPort } from './domain/eventos-bicicleta.port';
import { EventoAsignacionEstacion } from './domain/bicicleta';

async function sincronizar() {
  const app = await NestFactory.createApplicationContext(AppModule);

  try {
    const repositorio = app.get(BicicletaRepository);
    const eventos = app.get(EventosBicicletaPort);

    const bicicletas = await repositorio.listarAsignadas();

    let publicados = 0;

    for (const bicicleta of bicicletas) {
      const asignaciones = bicicleta.historial.filter(
        (evento): evento is EventoAsignacionEstacion => evento.tipo === 'ASIGNACION_ESTACION',
      );

      const ultimaAsignacion = asignaciones[asignaciones.length - 1];

      if (!ultimaAsignacion) {
        throw new Error(`La bicicleta ${bicicleta.id} no tiene histórico de asignación`);
      }

      const ubicacionAnterior = asignaciones[asignaciones.length - 2]?.ubicacion ?? null;

      await eventos.publicarAsignacion(
        bicicleta.id,
        bicicleta.gestorId,
        ubicacionAnterior,
        ultimaAsignacion,
      );

      publicados++;
    }

    console.log(`Eventos publicados: ${publicados}`);
  } finally {
    await app.close();
  }
}

void sincronizar().catch((error) => {
  console.error('Error al sincronizar las ocupaciones', error);
  process.exitCode = 1;
});

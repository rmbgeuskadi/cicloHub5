import { Injectable } from '@nestjs/common';
import { EventoEstacionRegistrada } from '@app/comun';

import { EstacionParaAsignacion } from '../domain/bicicleta';
import { EstacionesPort } from '../domain/estaciones.port';
import { ConexionMongo } from './conexion.mongo';

interface DocumentoEstacion {
  _id: string;
  gestorId: string;
  capacidad: number;
}

@Injectable()
export class EstacionesProyeccionMongo extends EstacionesPort {
  constructor(private readonly conexion: ConexionMongo) {
    super();
  }

  private coleccion() {
    return this.conexion.bd.collection<DocumentoEstacion>('estaciones_proyeccion');
  }

  async buscarPorId(gestorId: string, estacionId: string): Promise<EstacionParaAsignacion | null> {
    const documento = await this.coleccion().findOne({
      _id: estacionId,
      gestorId,
    });

    if (!documento) {
      return null;
    }

    return {
      id: documento._id,
      gestorId: documento.gestorId,
      capacidad: documento.capacidad,
    };
  }

  async guardarEstacion(evento: EventoEstacionRegistrada): Promise<void> {
    await this.coleccion().updateOne(
      { _id: evento.estacionId },
      {
        $set: {
          gestorId: evento.gestorId,
          capacidad: evento.capacidad,
        },
      },
      { upsert: true },
    );
  }
}

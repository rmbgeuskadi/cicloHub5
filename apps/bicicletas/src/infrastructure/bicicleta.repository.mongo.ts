import { Injectable } from '@nestjs/common';
import { Collection, MongoServerError } from 'mongodb';
import {
  Bicicleta,
  EstadoBicicleta,
  EventoBicicleta,
  UbicacionBicicleta,
  EventoAsignacionEstacion,
} from '../domain/bicicleta';
import { BicicletaRepository } from '../domain/bicicleta.repository';
import { ConexionMongo } from './conexion.mongo';

// Código de MongoDB para una clave duplicada.
const DUPLICADO = 11000;

interface DocumentoBicicleta {
  _id: string;
  gestorId: string;
  codigo: string;
  modelo: string;
  fechaAlta: string;
  estado: EstadoBicicleta;
  ubicacionActual?: UbicacionBicicleta | null;
  historial: EventoBicicleta[];
}

@Injectable()
export class BicicletaRepositoryMongo extends BicicletaRepository {
  private indices?: Promise<string[]>;

  constructor(private readonly conexion: ConexionMongo) {
    super();
  }

  async crear({ id, ...bicicleta }: Bicicleta): Promise<boolean> {
    const coleccion = await this.coleccion();
    try {
      await coleccion.insertOne({ _id: id, ...bicicleta });
      return true;
    } catch (error) {
      if (error instanceof MongoServerError && error.code === DUPLICADO) return false;
      throw error;
    }
  }

  async listarDe(gestorId: string): Promise<Bicicleta[]> {
    const coleccion = await this.coleccion();
    const documentos = await coleccion.find({ gestorId }).sort({ codigo: 1 }).toArray();
    return documentos.map(({ _id, ubicacionActual, ...resto }) => ({
      id: _id,
      ...resto,
      ubicacionActual: ubicacionActual ?? null,
    }));
  }

  async listarAsignadas(): Promise<Bicicleta[]> {
    const coleccion = await this.coleccion();

    const documentos = await coleccion.find({ ubicacionActual: { $ne: null } }).toArray();

    return documentos.map(({ _id, ubicacionActual, ...resto }) => ({
      id: _id,
      ...resto,
      ubicacionActual: ubicacionActual ?? null,
    }));
  }

  async buscarPorId(gestorId: string, id: string): Promise<Bicicleta | null> {
    const coleccion = await this.coleccion();

    const documento = await coleccion.findOne({
      _id: id,
      gestorId,
    });

    if (!documento) {
      return null;
    }

    const { _id, ubicacionActual, ...resto } = documento;

    return {
      id: _id,
      ...resto,
      ubicacionActual: ubicacionActual ?? null,
    };
  }

  async anclajesOcupados(gestorId: string, estacionId: string): Promise<number[]> {
    const coleccion = await this.coleccion();

    const documentos = await coleccion
      .find({
        gestorId,
        'ubicacionActual.estacionId': estacionId,
      })
      .toArray();

    return documentos.flatMap((documento) =>
      documento.ubicacionActual ? [documento.ubicacionActual.anclaje] : [],
    );
  }

  async guardarAsignacion(
    bicicletaAnterior: Bicicleta,
    evento: EventoAsignacionEstacion,
  ): Promise<boolean> {
    const coleccion = await this.coleccion();

    const ubicacionAnterior = bicicletaAnterior.ubicacionActual;

    const filtroUbicacion = ubicacionAnterior
      ? {
          'ubicacionActual.estacionId': ubicacionAnterior.estacionId,
          'ubicacionActual.anclaje': ubicacionAnterior.anclaje,
        }
      : {
          ubicacionActual: null,
        };

    try {
      const resultado = await coleccion.updateOne(
        {
          _id: bicicletaAnterior.id,
          gestorId: bicicletaAnterior.gestorId,
          estado: 'DISPONIBLE',
          ...filtroUbicacion,
        },
        {
          $set: {
            ubicacionActual: evento.ubicacion,
          },
          $push: {
            historial: evento,
          },
        },
      );

      return resultado.matchedCount === 1;
    } catch (error) {
      if (error instanceof MongoServerError && error.code === 11000) {
        return false;
      }

      throw error;
    }
  }

  // El código es único dentro de cada gestor. El índice se crea la primera vez que se usa.
  private async coleccion(): Promise<Collection<DocumentoBicicleta>> {
    const coleccion = this.conexion.bd.collection<DocumentoBicicleta>('bicicletas');
    this.indices ??= Promise.all([
      coleccion.createIndex({ gestorId: 1, codigo: 1 }, { unique: true }),
      coleccion.createIndex(
        {
          gestorId: 1,
          'ubicacionActual.estacionId': 1,
          'ubicacionActual.anclaje': 1,
        },
        {
          unique: true,
          partialFilterExpression: {
            'ubicacionActual.estacionId': { $type: 'string' },
            'ubicacionActual.anclaje': { $type: 'number' },
          },
        },
      ),
    ]);
    await this.indices;
    return coleccion;
  }
}

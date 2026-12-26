import { Injectable } from '@nestjs/common';
import { Collection, MongoServerError } from 'mongodb';
import {
  Bicicleta,
  EstadoBicicleta,
  EventoBicicleta,
  UbicacionBicicleta,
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
  private indices?: Promise<string>;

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

  // El código es único dentro de cada gestor. El índice se crea la primera vez que se usa.
  private async coleccion(): Promise<Collection<DocumentoBicicleta>> {
    const coleccion = this.conexion.bd.collection<DocumentoBicicleta>('bicicletas');
    this.indices ??= coleccion
      .createIndex({ gestorId: 1, codigo: 1 }, { unique: true })
      .catch((error: unknown) => {
        this.indices = undefined;
        throw error;
      });
    await this.indices;
    return coleccion;
  }
}

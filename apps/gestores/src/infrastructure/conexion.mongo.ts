import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { Db, MongoClient } from 'mongodb';

// La dirección sale del .env; el puerto 27018 es el del docker-compose.
export function uriMongo(): string {
  const usuario = encodeURIComponent(process.env.MONGO_INITDB_ROOT_USERNAME ?? '');
  const clave = encodeURIComponent(process.env.MONGO_INITDB_ROOT_PASSWORD ?? '');
  const host = process.env.MONGO_HOST ?? '127.0.0.1';
  const puerto = process.env.MONGO_PORT ?? '27018';
  return `mongodb://${usuario}:${clave}@${host}:${puerto}/?authSource=admin`;
}

// Una sola conexión para todo el servicio. Se abre al primer uso, no al arrancar.
@Injectable()
export class ConexionMongo implements OnModuleDestroy {
  private readonly cliente = new MongoClient(uriMongo(), { serverSelectionTimeoutMS: 5000 });

  get bd(): Db {
    return this.cliente.db(process.env.MONGO_DB ?? 'ciclohub');
  }

  onModuleDestroy(): Promise<void> {
    return this.cliente.close();
  }
}

import { Estacion } from './estacion';

export abstract class EstacionRepository {
  // Devuelve false si ese gestor ya tiene una estación con ese nombre.
  abstract crear(estacion: Estacion): Promise<boolean>;
  abstract listarDe(gestorId: string): Promise<Estacion[]>;
  abstract listarTodas(): Promise<Estacion[]>;
}

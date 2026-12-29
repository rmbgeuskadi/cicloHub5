import { Bicicleta } from '../entities/bicicleta';

export abstract class BicicletaRepository {
  // Devuelve false si ese gestor ya tiene una bicicleta con ese código.
  abstract crear(bicicleta: Bicicleta): Promise<boolean>;
  abstract listarDe(gestorId: string): Promise<Bicicleta[]>;
}

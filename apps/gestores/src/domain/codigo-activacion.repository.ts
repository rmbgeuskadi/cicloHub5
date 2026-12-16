import { CodigoActivacion } from './codigo-activacion';

export abstract class CodigoActivacionRepository {
  // Devuelve false si ese código ya existe.
  abstract crear(codigo: CodigoActivacion): Promise<boolean>;
  abstract listarDe(gestorId: string): Promise<CodigoActivacion[]>;
}

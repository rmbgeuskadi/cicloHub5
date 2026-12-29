import { Bicicleta, EventoAsignacionEstacion } from './bicicleta';

export abstract class BicicletaRepository {
  // Devuelve false si ese gestor ya tiene una bicicleta con ese código.
  abstract crear(bicicleta: Bicicleta): Promise<boolean>;
  abstract listarDe(gestorId: string): Promise<Bicicleta[]>;
  abstract buscarPorId(gestorId: string, id: string): Promise<Bicicleta | null>;

  abstract anclajesOcupados(gestorId: string, estacionId: string): Promise<number[]>;

  abstract guardarAsignacion(
    bicicletaAnterior: Bicicleta,
    evento: EventoAsignacionEstacion,
  ): Promise<boolean>;

  abstract listarAsignadas(): Promise<Bicicleta[]>;
}

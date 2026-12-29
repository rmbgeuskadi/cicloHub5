import { OcupacionEstacion } from './ocupacion-estacion';

export abstract class OcupacionEstacionRepository {
  abstract guardar(ocupacion: OcupacionEstacion): Promise<void>;

  abstract contarOcupados(gestorId: string, estacionId: string): Promise<number>;
}

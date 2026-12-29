import { Estacion } from './estacion';

export abstract class EventosEstacionPort {
  abstract publicarRegistro(estacion: Estacion): Promise<void>;
}

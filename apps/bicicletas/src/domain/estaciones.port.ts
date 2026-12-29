import { EstacionParaAsignacion } from './bicicleta';

export abstract class EstacionesPort {
  abstract buscarPorId(
    gestorId: string,
    estacionId: string,
  ): Promise<EstacionParaAsignacion | null>;
}

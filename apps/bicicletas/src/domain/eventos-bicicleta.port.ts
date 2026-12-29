import { EventoAsignacionEstacion, UbicacionBicicleta } from './bicicleta';

export abstract class EventosBicicletaPort {
  abstract publicarAsignacion(
    bicicletaId: string,
    gestorId: string,
    ubicacionAnterior: UbicacionBicicleta | null,
    evento: EventoAsignacionEstacion,
  ): Promise<void>;
}

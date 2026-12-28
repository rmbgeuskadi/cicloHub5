export const ESTACION_REGISTRADA = 'estacion.registrada';
export const BICICLETA_ASIGNADA = 'bicicleta.asignada';

export const COLA_BICICLETAS = 'bicicletas';
export const COLA_GESTORES = 'gestores';

export interface EventoEstacionRegistrada {
  estacionId: string;
  gestorId: string;
  capacidad: number;
}

export interface UbicacionBicicletaEvento {
  estacionId: string;
  anclaje: number;
}

export interface EventoBicicletaAsignada {
  bicicletaId: string;
  gestorId: string;
  ubicacionAnterior: UbicacionBicicletaEvento | null;
  ubicacionActual: UbicacionBicicletaEvento;
  fecha: string;
}

import { DomainError, Either, left, right, validacion, conflicto, noEncontrado } from '@app/comun';

export type EstadoBicicleta = 'DISPONIBLE';

export interface DatosBicicleta {
  codigo: string;
  modelo: string;
  // Día de alta en formato AAAA-MM-DD: es una fecha, no un instante, y así no depende de la zona horaria.
  fechaAlta: string;
}

export interface UbicacionBicicleta {
  estacionId: string;
  anclaje: number;
}

// Cada cambio de la bicicleta deja un evento: nunca se borran ni se modifican.
export interface EventoBicicletaBase {
  estado: EstadoBicicleta;
  fecha: Date;
}

export interface EventoAltaBicicleta extends EventoBicicletaBase {
  tipo: 'ALTA';
}

export interface EventoAsignacionEstacion extends EventoBicicletaBase {
  tipo: 'ASIGNACION_ESTACION';
  ubicacion: UbicacionBicicleta;
}

export type EventoBicicleta = EventoAltaBicicleta | EventoAsignacionEstacion;

export interface Bicicleta extends DatosBicicleta {
  id: string;
  // Gestor propietario: cada gestor solo ve y gestiona las suyas.
  gestorId: string;
  estado: EstadoBicicleta;
  ubicacionActual: UbicacionBicicleta | null;
  historial: EventoBicicleta[];
}

export interface EstacionParaAsignacion {
  id: string;
  gestorId: string;
  capacidad: number;
}

export const MAX_CODIGO = 30;
export const MAX_MODELO = 100;

const CODIGO = /^[A-Z0-9._-]+$/;
const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const DIA_MS = 24 * 60 * 60 * 1000;

// Comprueba los datos y los normaliza: el código va en mayúsculas para que "bici-1" y "BICI-1"
// cuenten como duplicados.
export function validarBicicleta(
  datos: Partial<Record<keyof DatosBicicleta, unknown>>,
  ahora: Date = new Date(),
): Either<DomainError, DatosBicicleta> {
  const codigo = texto(datos.codigo).trim().toUpperCase();
  const modelo = texto(datos.modelo).trim();
  const fechaAlta = texto(datos.fechaAlta).trim();

  const errores = [
    (!CODIGO.test(codigo) || codigo.length > MAX_CODIGO) &&
      `codigo (obligatorio, hasta ${MAX_CODIGO} letras, números, puntos, guiones o guiones bajos)`,
    (!modelo || modelo.length > MAX_MODELO) &&
      `modelo (obligatorio, máximo ${MAX_MODELO} caracteres)`,
    !esFechaValida(fechaAlta, ahora) && 'fechaAlta (fecha válida AAAA-MM-DD, no futura)',
  ].filter(Boolean);

  return errores.length > 0
    ? left(validacion(`Campos no válidos: ${errores.join(', ')}`))
    : right({ codigo, modelo, fechaAlta });
}

// Toda bicicleta nace disponible y con su primer evento en el histórico.
export function darDeAlta(
  id: string,
  gestorId: string,
  datos: DatosBicicleta,
  ahora: Date = new Date(),
): Bicicleta {
  return {
    id,
    gestorId,
    ...datos,
    estado: 'DISPONIBLE',
    ubicacionActual: null,
    historial: [{ tipo: 'ALTA', estado: 'DISPONIBLE', fecha: ahora }],
  };
}

export function asignarAEstacion(
  bicicleta: Bicicleta,
  estacion: EstacionParaAsignacion,
  anclajesOcupados: number[],
  ahora: Date = new Date(),
): Either<DomainError, Bicicleta> {
  if (bicicleta.gestorId !== estacion.gestorId) {
    return left(noEncontrado('Estación no encontrada'));
  }

  if (bicicleta.estado !== 'DISPONIBLE') {
    return left(conflicto('La bicicleta no está disponible'));
  }

  if (bicicleta.ubicacionActual?.estacionId === estacion.id) {
    return right(bicicleta);
  }

  const ocupados = new Set(anclajesOcupados);
  let anclaje = 1;

  while (anclaje <= estacion.capacidad && ocupados.has(anclaje)) {
    anclaje++;
  }

  if (anclaje > estacion.capacidad) {
    return left(conflicto('La estación está llena'));
  }

  const ubicacion: UbicacionBicicleta = {
    estacionId: estacion.id,
    anclaje,
  };

  return right<Bicicleta>({
    ...bicicleta,
    ubicacionActual: ubicacion,
    historial: [
      ...bicicleta.historial,
      {
        tipo: 'ASIGNACION_ESTACION',
        estado: bicicleta.estado,
        fecha: ahora,
        ubicacion,
      },
    ],
  });
}

function esFechaValida(valor: string, ahora: Date): boolean {
  if (!FECHA.test(valor)) return false;
  const fecha = new Date(`${valor}T00:00:00Z`);
  // Rechaza días que no existen, como el 31 de febrero.
  if (Number.isNaN(fecha.getTime()) || fecha.toISOString().slice(0, 10) !== valor) return false;
  // Se admite hasta mañana (UTC) para no rechazar el "hoy" de quien está en otra zona horaria.
  return fecha.getTime() <= ahora.getTime() + DIA_MS;
}

const texto = (valor: unknown) => (typeof valor === 'string' ? valor : '');

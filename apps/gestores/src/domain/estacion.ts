import { DomainError, Either, left, right, validacion } from '@app/comun';

export interface DatosEstacion {
  nombre: string;
  direccion: string;
  latitud: number;
  longitud: number;
  // Número de anclajes de la estación.
  capacidad: number;
}

export interface Estacion extends DatosEstacion {
  id: string;
  // Gestor propietario: cada gestor solo ve y gestiona las suyas.
  gestorId: string;
}

export const MAX_NOMBRE = 100;
export const MAX_DIRECCION = 200;

// Comprueba los datos y los normaliza. El límite de anclajes lo marca el plan del gestor.
export function validarEstacion(
  datos: Partial<Record<keyof DatosEstacion, unknown>>,
  maxAnclajes: number,
): Either<DomainError, DatosEstacion> {
  const nombre = texto(datos.nombre).trim();
  const direccion = texto(datos.direccion).trim();
  const { latitud, longitud, capacidad } = datos;

  const errores = [
    (!nombre || nombre.length > MAX_NOMBRE) &&
      `nombre (obligatorio, máximo ${MAX_NOMBRE} caracteres)`,
    (!direccion || direccion.length > MAX_DIRECCION) &&
      `direccion (obligatoria, máximo ${MAX_DIRECCION} caracteres)`,
    !esNumeroEntre(latitud, -90, 90) && 'latitud (entre -90 y 90)',
    !esNumeroEntre(longitud, -180, 180) && 'longitud (entre -180 y 180)',
    !(Number.isInteger(capacidad) && (capacidad as number) >= 1) && 'capacidad (entero desde 1)',
  ].filter(Boolean);

  if (errores.length > 0) return left(validacion(`Campos no válidos: ${errores.join(', ')}`));
  if ((capacidad as number) > maxAnclajes) {
    return left(validacion(`Tu plan permite como máximo ${maxAnclajes} anclajes por estación`));
  }
  return right({
    nombre,
    direccion,
    latitud: latitud as number,
    longitud: longitud as number,
    capacidad: capacidad as number,
  });
}

// Solo números de verdad: "40.4" como texto o NaN no valen.
function esNumeroEntre(valor: unknown, minimo: number, maximo: number): boolean {
  return typeof valor === 'number' && Number.isFinite(valor) && valor >= minimo && valor <= maximo;
}

const texto = (valor: unknown) => (typeof valor === 'string' ? valor : '');

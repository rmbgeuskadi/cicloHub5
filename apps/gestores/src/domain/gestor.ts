import { DomainError, Either, left, right, validacion } from '@app/comun';

export interface DatosAlta {
  nombre: string;
  nif: string;
  email: string;
}

export interface Invitacion {
  hash: string;
  caduca: Date;
}

export interface Gestor {
  id: string;
  nombre: string;
  nif: string;
  email: string;
  plan: 'BASICO';
  // Sin contraseña hasta que el gestor la crea desde el enlace del correo.
  passwordHash: string | null;
  invitacionHash: string | null;
  invitacionCaduca: Date | null;
}

// NIF (8 dígitos y letra), NIE (X, Y o Z) o CIF (letra, 7 dígitos y control).
const NIF_CIF = /^(\d{8}[A-Z]|[XYZ]\d{7}[A-Z]|[ABCDEFGHJNPQRSUVW]\d{7}[0-9A-J])$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Comprueba los datos y los normaliza para que los duplicados se detecten siempre.
export function validarAlta(datos: Partial<DatosAlta>): Either<DomainError, DatosAlta> {
  const nombre = texto(datos.nombre).trim();
  const nif = texto(datos.nif).replace(/[\s-]/g, '').toUpperCase();
  const email = texto(datos.email).trim().toLowerCase();

  const erroneos = [!nombre && 'nombre', !NIF_CIF.test(nif) && 'nif', !EMAIL.test(email) && 'email']
    .filter(Boolean)
    .join(', ');

  return erroneos
    ? left(validacion(`Campos no válidos: ${erroneos}`))
    : right({ nombre, nif, email });
}

// Al menos 12 caracteres con mayúscula, minúscula, número y símbolo.
const REQUISITOS_PASSWORD = [/.{12,}/, /\p{Lu}/u, /\p{Ll}/u, /\d/, /[^\p{L}\p{N}]/u];

export function validarPassword(valor: unknown): Either<DomainError, string> {
  const password = texto(valor);
  // bcrypt ignora lo que pase de 72 bytes.
  const segura =
    Buffer.byteLength(password) <= 72 && REQUISITOS_PASSWORD.every((r) => r.test(password));
  return segura
    ? right(password)
    : left(
        validacion(
          'La contraseña debe tener entre 12 y 72 caracteres, con mayúscula, minúscula, número y símbolo',
        ),
      );
}

function texto(valor: unknown): string {
  return typeof valor === 'string' ? valor : '';
}

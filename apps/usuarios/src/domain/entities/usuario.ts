import { DomainError, Either, left, right, validacion } from '@app/comun';

export interface DatosRegistro {
  codigoActivacion: string;
  nombre: string;
  apellidos: string;
  email: string;
  telefono: string;
  fechaNacimiento: string;
  contrasena: string;
  consentimiento: boolean;
}

export interface Usuario {
  id: string;
  gestorId: string;
  nombre: string;
  apellidos: string;
  email: string;
  telefono: string;
  fechaNacimiento: string;
  passwordHash: string;
  consentimiento: boolean;
}

const NUM_TELEFONO = /^\d{9}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const CODIGO_ACTIVACION = /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{10}$/;

// Comprueba los datos y los normaliza.
export function validarRegistro(datos: Partial<DatosRegistro>): Either<DomainError, DatosRegistro> {
  const codigoActivacion = texto(datos.codigoActivacion).trim().toUpperCase();
  const nombre = texto(datos.nombre).trim();
  const apellidos = texto(datos.apellidos).trim();
  const email = texto(datos.email).trim().toLowerCase();
  const telefono = texto(datos.telefono).replace(/[\s-]/g, '');
  const fechaNacimiento = texto(datos.fechaNacimiento).trim();
  const contrasena = texto(datos.contrasena);
  const consentimiento = datos.consentimiento === true;

  const erroneos = [
    !CODIGO_ACTIVACION.test(codigoActivacion) && 'codigoActivacion',
    !nombre && 'nombre',
    !apellidos && 'apellidos',
    !EMAIL.test(email) && 'email',
    !NUM_TELEFONO.test(telefono) && 'telefono',
    !esFechaValida(fechaNacimiento) && 'fechaNacimiento',
    validarPassword(contrasena).isLeft() && 'contrasena',
    !consentimiento && 'consentimiento',
  ]
    .filter(Boolean)
    .join(', ');

  return erroneos
    ? left(validacion(`Campos no válidos: ${erroneos}`))
    : right({
        codigoActivacion,
        nombre,
        apellidos,
        email,
        telefono,
        fechaNacimiento,
        contrasena,
        consentimiento,
      });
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
          'La contraseña debe tener al menos 12 caracteres y no superar los 72 bytes, con mayúscula, minúscula, número y símbolo',
        ),
      );
}

// Comprueba que la fecha existe y no es futura.
function esFechaValida(valor: string): boolean {
  if (!FECHA.test(valor)) return false;

  const fecha = new Date(`${valor}T00:00:00Z`);

  return (
    !Number.isNaN(fecha.getTime()) &&
    fecha.toISOString().slice(0, 10) === valor &&
    fecha.getTime() <= Date.now()
  );
}

function texto(valor: unknown): string {
  return typeof valor === 'string' ? valor : '';
}

// Crea el usuario a partir de los datos previamente validados.
export function registrarUsuario(
  id: string,
  gestorId: string,
  datos: DatosRegistro,
  passwordHash: string,
): Usuario {
  return {
    id,
    gestorId,
    nombre: datos.nombre,
    apellidos: datos.apellidos,
    email: datos.email,
    telefono: datos.telefono,
    fechaNacimiento: datos.fechaNacimiento,
    passwordHash,
    consentimiento: datos.consentimiento,
  };
}

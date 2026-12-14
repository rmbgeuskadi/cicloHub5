import { validarAlta, validarPassword } from './gestor';

const validos = { nombre: 'Ayuntamiento de Murcia', nif: 'P3003000C', email: 'bicis@murcia.es' };

describe('Alta de gestor', () => {
  it('acepta datos válidos y normaliza el NIF/CIF y el email', () => {
    const resultado = validarAlta({ ...validos, nif: ' p-3003000c ', email: 'Bicis@Murcia.ES' });

    expect(resultado.value).toEqual(validos);
  });

  it.each(['12345678Z', 'X1234567L', 'B12345678'])('acepta el identificador %s', (nif) => {
    expect(validarAlta({ ...validos, nif }).isRight()).toBe(true);
  });

  it.each([
    ['nombre', '   '],
    ['nif', '1234'],
    ['email', 'sin-arroba'],
    ['email', undefined],
  ])('rechaza un valor no válido en %s', (campo, valor) => {
    const resultado = validarAlta({ ...validos, [campo]: valor });

    expect(resultado.value).toEqual({ tipo: 'VALIDACION', mensaje: `Campos no válidos: ${campo}` });
  });

  it.each(['corta', 'x'.repeat(73), undefined])('rechaza la contraseña %s', (password) => {
    expect(validarPassword(password).isLeft()).toBe(true);
  });

  it('acepta una contraseña de 8 caracteres o más', () => {
    expect(validarPassword('clave-segura').value).toBe('clave-segura');
  });
});

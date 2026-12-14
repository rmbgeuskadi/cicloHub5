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

  it.each([
    ['demasiado corta', 'Clave-1'],
    ['sin mayúscula', 'clave-segura-2026'],
    ['sin minúscula', 'CLAVE-SEGURA-2026'],
    ['sin número', 'Clave-segura-larga'],
    ['sin símbolo', 'ClaveSegura2026'],
    ['demasiado larga', `Aa1-${'x'.repeat(70)}`],
    ['vacía', undefined],
  ])('rechaza una contraseña %s', (_caso, password) => {
    expect(validarPassword(password).isLeft()).toBe(true);
  });

  it('acepta una contraseña que cumple todos los requisitos', () => {
    expect(validarPassword('Clave-segura-2026').value).toBe('Clave-segura-2026');
  });
});

import { darDeAlta, validarBicicleta } from './bicicleta';

const ahora = new Date('2026-12-15T12:00:00Z');
const valida = { codigo: 'bici-001', modelo: '  Urbana 7V  ', fechaAlta: '2026-12-01' };

describe('Validación de la bicicleta', () => {
  it('acepta unos datos correctos, normaliza el código y quita espacios', () => {
    const resultado = validarBicicleta(valida, ahora);

    expect(resultado.isRight()).toBe(true);
    expect(resultado.value).toEqual({
      codigo: 'BICI-001',
      modelo: 'Urbana 7V',
      fechaAlta: '2026-12-01',
    });
  });

  it.each([
    ['sin código', { codigo: '  ' }],
    ['código con espacios dentro', { codigo: 'BICI 1' }],
    ['código con símbolos raros', { codigo: 'BICI/1' }],
    ['código demasiado largo', { codigo: 'A'.repeat(31) }],
    ['sin modelo', { modelo: '' }],
    ['modelo demasiado largo', { modelo: 'M'.repeat(101) }],
    ['sin fecha', { fechaAlta: '' }],
    ['fecha con otro formato', { fechaAlta: '01/12/2026' }],
    ['fecha inexistente', { fechaAlta: '2026-02-31' }],
    ['fecha futura', { fechaAlta: '2027-01-01' }],
    ['código que no es texto', { codigo: 123 }],
  ])('rechaza: %s', (_caso, cambio) => {
    expect(validarBicicleta({ ...valida, ...cambio }, ahora).isLeft()).toBe(true);
  });

  it('acepta el día de hoy y el de mañana, por las zonas horarias', () => {
    expect(validarBicicleta({ ...valida, fechaAlta: '2026-12-15' }, ahora).isRight()).toBe(true);
    expect(validarBicicleta({ ...valida, fechaAlta: '2026-12-16' }, ahora).isRight()).toBe(true);
    expect(validarBicicleta({ ...valida, fechaAlta: '2026-12-17' }, ahora).isLeft()).toBe(true);
  });

  it('rechaza un cuerpo vacío', () => {
    expect(validarBicicleta({}, ahora).isLeft()).toBe(true);
  });
});

describe('Alta de la bicicleta', () => {
  it('nace disponible y con el alta como primer evento del histórico', () => {
    const datos = { codigo: 'BICI-001', modelo: 'Urbana 7V', fechaAlta: '2026-12-01' };

    const bicicleta = darDeAlta('b1', 'g1', datos, ahora);

    expect(bicicleta).toMatchObject({ id: 'b1', gestorId: 'g1', estado: 'DISPONIBLE', ...datos });
    expect(bicicleta.historial).toEqual([{ tipo: 'ALTA', estado: 'DISPONIBLE', fecha: ahora }]);
  });
});

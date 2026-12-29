import { Plan } from './plan';

const validos = { maxEstaciones: 10, maxBicicletas: 100, maxAnclajesPorEstacion: 10 };

describe('Plan Básico', () => {
  it('se define con los límites indicados', () => {
    const resultado = Plan.definirBasico(validos);

    expect(resultado.isRight()).toBe(true);
    expect(resultado.value).toMatchObject({ id: 'BASICO', ...validos });
  });

  it.each([
    ['negativo', -1],
    ['cero', 0],
    ['con decimales', 2.5],
    ['vacío', undefined],
    ['nulo', null],
    ['texto', '10'],
  ])('rechaza un límite %s', (_caso, valor) => {
    const resultado = Plan.definirBasico({ ...validos, maxBicicletas: valor as number });

    expect(resultado.isLeft()).toBe(true);
    expect(resultado.value).toMatchObject({
      tipo: 'VALIDACION',
      mensaje: expect.stringContaining('maxBicicletas'),
    });
  });
});

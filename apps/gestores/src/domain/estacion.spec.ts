import { validarEstacion } from './estacion';

const valida = {
  nombre: '  Plaza Circular  ',
  direccion: 'Plaza Circular, Murcia',
  latitud: 37.9922,
  longitud: -1.1307,
  capacidad: 10,
};

describe('Validación de la estación', () => {
  it('acepta unos datos correctos y quita los espacios sobrantes', () => {
    const resultado = validarEstacion(valida, 10);

    expect(resultado.isRight()).toBe(true);
    expect(resultado.value).toMatchObject({ nombre: 'Plaza Circular', capacidad: 10 });
  });

  it.each([
    ['sin nombre', { nombre: '   ' }],
    ['sin dirección', { direccion: '' }],
    ['latitud fuera de rango', { latitud: 90.1 }],
    ['longitud fuera de rango', { longitud: -180.5 }],
    ['latitud como texto', { latitud: '37.99' }],
    ['coordenada no numérica', { longitud: NaN }],
    ['capacidad cero', { capacidad: 0 }],
    ['capacidad decimal', { capacidad: 2.5 }],
    ['capacidad como texto', { capacidad: '5' }],
  ])('rechaza: %s', (_caso, cambio) => {
    expect(validarEstacion({ ...valida, ...cambio }, 10).isLeft()).toBe(true);
  });

  it('acepta las coordenadas de los extremos', () => {
    expect(validarEstacion({ ...valida, latitud: -90, longitud: 180 }, 10).isRight()).toBe(true);
  });

  it('rechaza más anclajes de los que permite el plan', () => {
    const resultado = validarEstacion({ ...valida, capacidad: 11 }, 10);

    expect(resultado.isLeft()).toBe(true);
    expect(resultado.value).toMatchObject({ mensaje: expect.stringContaining('10') });
  });

  it('rechaza un cuerpo vacío', () => {
    expect(validarEstacion({}, 10).isLeft()).toBe(true);
  });
});

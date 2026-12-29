import { darDeAlta, validarBicicleta, asignarAEstacion } from './bicicleta';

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

describe('Asignación de bicicleta a estación', () => {
  const fechaAlta = new Date('2026-12-20T10:00:00Z');
  const fechaAsignacion = new Date('2026-12-26T10:00:00Z');

  const bicicleta = darDeAlta(
    'bicicleta-1',
    'gestor-1',
    {
      codigo: 'B001',
      modelo: 'Bicicleta urbana',
      fechaAlta: '2026-12-20',
    },
    fechaAlta,
  );

  const estacion = {
    id: 'estacion-1',
    gestorId: 'gestor-1',
    capacidad: 3,
  };

  it('asigna una bicicleta disponible a una estación vacía', () => {
    const resultado = asignarAEstacion(bicicleta, estacion, [], fechaAsignacion);

    expect(resultado.isRight()).toBe(true);
    expect(resultado.value).toMatchObject({
      estado: 'DISPONIBLE',
      ubicacionActual: {
        estacionId: 'estacion-1',
        anclaje: 1,
      },
    });
  });

  it('asigna la bicicleta cuando queda un único anclaje libre', () => {
    const resultado = asignarAEstacion(bicicleta, estacion, [1, 2], fechaAsignacion);

    expect(resultado.isRight()).toBe(true);
    expect(resultado.value).toMatchObject({
      ubicacionActual: {
        estacionId: 'estacion-1',
        anclaje: 3,
      },
    });
  });

  it('rechaza la asignación cuando la estación está llena', () => {
    const resultado = asignarAEstacion(bicicleta, estacion, [1, 2, 3], fechaAsignacion);

    expect(resultado.isLeft()).toBe(true);
    expect(resultado.value).toMatchObject({
      tipo: 'CONFLICTO',
      mensaje: 'La estación está llena',
    });
  });

  it('añade la asignación al historial conservando el evento de alta', () => {
    const resultado = asignarAEstacion(bicicleta, estacion, [], fechaAsignacion);

    expect(resultado.isRight()).toBe(true);
    expect(resultado.value).toMatchObject({
      historial: [
        {
          tipo: 'ALTA',
          estado: 'DISPONIBLE',
          fecha: fechaAlta,
        },
        {
          tipo: 'ASIGNACION_ESTACION',
          estado: 'DISPONIBLE',
          fecha: fechaAsignacion,
          ubicacion: {
            estacionId: 'estacion-1',
            anclaje: 1,
          },
        },
      ],
    });
  });

  it('rechaza la asignación a una estación de otro gestor', () => {
    const otraEstacion = {
      ...estacion,
      gestorId: 'gestor-2',
    };

    const resultado = asignarAEstacion(bicicleta, otraEstacion, [], fechaAsignacion);

    expect(resultado.isLeft()).toBe(true);
  });

  it('no modifica la bicicleta original durante la asignación', () => {
    asignarAEstacion(bicicleta, estacion, [], fechaAsignacion);

    expect(bicicleta.ubicacionActual).toBeNull();
    expect(bicicleta.historial).toHaveLength(1);
  });
});

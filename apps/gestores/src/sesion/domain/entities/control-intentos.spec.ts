import { ControlIntentos } from './control-intentos';

describe('Control de intentos de acceso', () => {
  let ahora: number;
  let control: ControlIntentos;

  beforeEach(() => {
    ahora = 0;
    control = new ControlIntentos(() => ahora);
  });

  const agotar = () => {
    for (let i = 0; i < 5; i++) expect(control.permitir('clave')).toBe(true);
  };

  it('bloquea a partir del sexto intento', () => {
    agotar();

    expect(control.permitir('clave')).toBe(false);
    expect(control.permitir('otra')).toBe(true);
  });

  it('desbloquea pasados 15 minutos', () => {
    agotar();
    ahora = 15 * 60 * 1000;

    expect(control.permitir('clave')).toBe(true);
  });

  it('reinicia la cuenta al acertar', () => {
    agotar();
    control.olvidar('clave');

    expect(control.permitir('clave')).toBe(true);
  });
});

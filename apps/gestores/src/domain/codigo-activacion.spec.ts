import { CodigoActivacion, generarCodigo, usarCodigo } from './codigo-activacion';

describe('Código de activación', () => {
  it('se genera activo y a nombre del gestor', () => {
    expect(generarCodigo('g1')).toMatchObject({ gestorId: 'g1', estado: 'ACTIVO' });
  });

  it('tiene 10 caracteres y ninguno que se confunda al copiarlo', () => {
    expect(generarCodigo('g1').codigo).toMatch(/^[A-HJKMNP-Z2-9]{10}$/);
  });

  it('no se repite al generar muchos', () => {
    const codigos = Array.from({ length: 1000 }, () => generarCodigo('g1').codigo);

    expect(new Set(codigos).size).toBe(1000);
  });

  it('pasa a usado la primera vez', () => {
    const resultado = usarCodigo(generarCodigo('g1'));

    expect(resultado.isRight()).toBe(true);
    expect(resultado.value).toMatchObject({ estado: 'USADO' });
  });

  it('no se puede usar una segunda vez', () => {
    const usado = usarCodigo(generarCodigo('g1')).value as CodigoActivacion;

    const resultado = usarCodigo(usado);

    expect(resultado.isLeft()).toBe(true);
    expect(resultado.value).toMatchObject({ tipo: 'CONFLICTO' });
  });
});

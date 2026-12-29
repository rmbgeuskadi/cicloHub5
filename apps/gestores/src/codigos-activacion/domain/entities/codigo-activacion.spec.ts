import {
  CodigoActivacion,
  generarCodigo,
  usarCodigo,
  CodigoConReserva,
  reservarCodigo,
  confirmarCodigo,
  liberarCodigo,
} from './codigo-activacion';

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

describe('Ciclo de vida del código de activación', () => {
  const usuarioId = 'usuario-1';
  const otroUsuarioId = 'usuario-2';

  const codigoActivo: CodigoConReserva = {
    codigo: 'ABCD234EFG',
    gestorId: 'gestor-1',
    estado: 'ACTIVO',
    usuarioId: null,
    creadoEn: new Date('2026-01-01T10:00:00Z'),
  };

  const codigoReservado: CodigoConReserva = {
    ...codigoActivo,
    estado: 'RESERVADO',
    usuarioId,
  };

  const codigoUsado: CodigoConReserva = {
    ...codigoActivo,
    estado: 'USADO',
    usuarioId,
  };

  describe('Reserva del código de activación', () => {
    it('permite reservar un código activo', () => {
      const resultado = reservarCodigo(codigoActivo, usuarioId);

      expect(resultado.isRight()).toBe(true);
      expect(resultado.value).toEqual(codigoReservado);
    });

    it('rechaza la reserva de un código utilizado', () => {
      const resultado = reservarCodigo(codigoUsado, usuarioId);

      expect(resultado.isLeft()).toBe(true);
      expect(resultado.value).toMatchObject({
        tipo: 'CONFLICTO',
      });
    });

    it('rechaza la reserva de un código reservado por otro usuario', () => {
      const resultado = reservarCodigo(codigoReservado, otroUsuarioId);

      expect(resultado.isLeft()).toBe(true);
      expect(resultado.value).toMatchObject({
        tipo: 'CONFLICTO',
      });
    });

    it('permite repetir la reserva por el mismo usuario', () => {
      const resultado = reservarCodigo(codigoReservado, usuarioId);

      expect(resultado.isRight()).toBe(true);
      expect(resultado.value).toEqual(codigoReservado);
    });
  });

  describe('Confirmación del código de activación', () => {
    it('confirma un código reservado por el mismo usuario', () => {
      const resultado = confirmarCodigo(codigoReservado, usuarioId);

      expect(resultado.isRight()).toBe(true);
      expect(resultado.value).toEqual(codigoUsado);
    });

    it('rechaza la confirmación de un código activo', () => {
      const resultado = confirmarCodigo(codigoActivo, usuarioId);

      expect(resultado.isLeft()).toBe(true);
      expect(resultado.value).toMatchObject({
        tipo: 'CONFLICTO',
      });
    });

    it('rechaza la confirmación de un código reservado por otro usuario', () => {
      const resultado = confirmarCodigo(codigoReservado, otroUsuarioId);

      expect(resultado.isLeft()).toBe(true);
      expect(resultado.value).toMatchObject({
        tipo: 'CONFLICTO',
      });
    });

    it('permite repetir la confirmación por el mismo usuario', () => {
      const resultado = confirmarCodigo(codigoUsado, usuarioId);

      expect(resultado.isRight()).toBe(true);
      expect(resultado.value).toEqual(codigoUsado);
    });

    it('rechaza la confirmación de un código utilizado por otro usuario', () => {
      const resultado = confirmarCodigo(codigoUsado, otroUsuarioId);

      expect(resultado.isLeft()).toBe(true);
      expect(resultado.value).toMatchObject({
        tipo: 'CONFLICTO',
      });
    });
  });

  describe('Liberación del código de activación', () => {
    it('libera un código reservado por el mismo usuario', () => {
      const resultado = liberarCodigo(codigoReservado, usuarioId);

      expect(resultado.isRight()).toBe(true);
      expect(resultado.value).toEqual(codigoActivo);
    });

    it('rechaza la liberación de un código reservado por otro usuario', () => {
      const resultado = liberarCodigo(codigoReservado, otroUsuarioId);

      expect(resultado.isLeft()).toBe(true);
      expect(resultado.value).toMatchObject({
        tipo: 'CONFLICTO',
      });
    });

    it('rechaza la liberación de un código utilizado', () => {
      const resultado = liberarCodigo(codigoUsado, usuarioId);

      expect(resultado.isLeft()).toBe(true);
      expect(resultado.value).toMatchObject({
        tipo: 'CONFLICTO',
      });
    });

    it('permite liberar un código que ya está activo', () => {
      const resultado = liberarCodigo(codigoActivo, usuarioId);

      expect(resultado.isRight()).toBe(true);
      expect(resultado.value).toEqual(codigoActivo);
    });
  });
});

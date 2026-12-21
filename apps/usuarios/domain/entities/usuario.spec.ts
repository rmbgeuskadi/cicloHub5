import { DatosRegistro, validarRegistro, validarPassword, registrarUsuario } from './usuario';

describe('Usuario', () => {
  const datosValidos: DatosRegistro = {
    codigoActivacion: 'ABCD234EFG',
    nombre: 'Lucía',
    apellidos: 'Olmos Martínez',
    email: 'lucia@example.com',
    telefono: '600123456',
    fechaNacimiento: '1998-05-15',
    contrasena: 'Clave-segura-2026',
    consentimiento: true,
  };

  describe('Validación del registro', () => {
    it('acepta unos datos de registro válidos', () => {
      const resultado = validarRegistro(datosValidos);

      expect(resultado.isRight()).toBe(true);
      expect(resultado.value).toEqual(datosValidos);
    });

    describe('Campos obligatorios', () => {
      const campos: (keyof DatosRegistro)[] = [
        'codigoActivacion',
        'nombre',
        'apellidos',
        'email',
        'telefono',
        'fechaNacimiento',
        'contrasena',
        'consentimiento',
      ];

      it.each(campos)('rechaza el registro si falta %s', (campo) => {
        const datos: Partial<DatosRegistro> = { ...datosValidos };
        delete datos[campo];

        const resultado = validarRegistro(datos);

        expect(resultado.isLeft()).toBe(true);
        expect(resultado.value).toMatchObject({
          tipo: 'VALIDACION',
          mensaje: expect.stringContaining(campo),
        });
      });

      it('rechaza un cuerpo vacío', () => {
        expect(validarRegistro({}).isLeft()).toBe(true);
      });

      it.each(['nombre', 'apellidos'])('rechaza %s formado únicamente por espacios', (campo) => {
        expect(
          validarRegistro({
            ...datosValidos,
            [campo]: '   ',
          }).isLeft(),
        ).toBe(true);
      });
    });

    describe('Particiones de equivalencia y valores límite', () => {
      it.each(['correo-invalido', 'usuario@', '@correo.es'])(
        'rechaza el email inválido %s',
        (email) => {
          expect(validarRegistro({ ...datosValidos, email }).isLeft()).toBe(true);
        },
      );

      // Valores límite del teléfono: 8, 9 y 10 dígitos.
      it.each([
        { telefono: '60012345', valido: false },
        { telefono: '600123456', valido: true },
        { telefono: '6001234567', valido: false },
        { telefono: '60012345A', valido: false },
      ])('valida el teléfono $telefono', ({ telefono, valido }) => {
        const resultado = validarRegistro({
          ...datosValidos,
          telefono,
        });

        expect(resultado.isRight()).toBe(valido);
      });

      // Valores límite del código de activación: 9, 10 y 11 caracteres.
      it.each([
        { codigo: 'ABCD234EF', valido: false },
        { codigo: 'ABCD234EFG', valido: true },
        { codigo: 'ABCD234EFGH', valido: false },
        { codigo: 'ABCD234EF0', valido: false },
      ])('valida el código $codigo', ({ codigo, valido }) => {
        const resultado = validarRegistro({
          ...datosValidos,
          codigoActivacion: codigo,
        });

        expect(resultado.isRight()).toBe(valido);
      });

      it.each(['15/05/1998', '2000-02-31', '1998-13-15', '2999-01-01'])(
        'rechaza la fecha de nacimiento %s',
        (fechaNacimiento) => {
          expect(
            validarRegistro({
              ...datosValidos,
              fechaNacimiento,
            }).isLeft(),
          ).toBe(true);
        },
      );

      it('rechaza el registro sin consentimiento', () => {
        expect(
          validarRegistro({
            ...datosValidos,
            consentimiento: false,
          }).isLeft(),
        ).toBe(true);
      });
    });
  });

  describe('Validación de contraseña: condiciones', () => {
    it.each([
      ['sin mayúscula', 'clave-segura-2026'],
      ['sin minúscula', 'CLAVE-SEGURA-2026'],
      ['sin número', 'Clave-segura-larga'],
      ['sin símbolo', 'ClaveSegura2026'],
    ])('rechaza una contraseña %s', (_caso, contrasena) => {
      expect(validarPassword(contrasena).isLeft()).toBe(true);
    });

    it('acepta una contraseña que cumple todas las condiciones', () => {
      expect(validarPassword(datosValidos.contrasena).isRight()).toBe(true);
    });
  });

  describe('Validación de contraseña: valores límite', () => {
    it.each([
      { longitud: 11, valido: false },
      { longitud: 12, valido: true },
      { longitud: 13, valido: true },
      { longitud: 71, valido: true },
      { longitud: 72, valido: true },
      { longitud: 73, valido: false },
    ])('valida una contraseña de $longitud caracteres ASCII', ({ longitud, valido }) => {
      const contrasena = `Aa1!${'x'.repeat(longitud - 4)}`;

      expect(validarPassword(contrasena).isRight()).toBe(valido);
    });

    it('rechaza una contraseña que supera los 72 bytes', () => {
      const contrasena = `Aa1!${'á'.repeat(35)}`;

      expect(validarPassword(contrasena).isLeft()).toBe(true);
    });
  });

  describe('Creación del usuario', () => {
    it('crea el usuario con sus datos, gestor y contraseña cifrada', () => {
      const usuario = registrarUsuario('usuario-1', 'gestor-1', datosValidos, 'hash-contrasena');

      expect(usuario).toEqual({
        id: 'usuario-1',
        gestorId: 'gestor-1',
        nombre: datosValidos.nombre,
        apellidos: datosValidos.apellidos,
        email: datosValidos.email,
        telefono: datosValidos.telefono,
        fechaNacimiento: datosValidos.fechaNacimiento,
        passwordHash: 'hash-contrasena',
        consentimiento: true,
      });
    });

    it('no almacena la contraseña en texto plano ni el código de activación', () => {
      const usuario = registrarUsuario('usuario-1', 'gestor-1', datosValidos, 'hash-contrasena');

      expect(usuario).not.toHaveProperty('contrasena');
      expect(usuario).not.toHaveProperty('codigoActivacion');
    });
  });
});

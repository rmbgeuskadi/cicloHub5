import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { hash } from 'bcryptjs';
import request from 'supertest';
import { GestoresService } from '../../../gestores/application/services/gestores.service';
import { SesionService } from '../../application/services/sesion.service';
import { Cifrador } from '../../domain/ports/cifrador';
import { ControlIntentos } from '../../domain/entities/control-intentos';
import { GestorRepository } from '../../../gestores/domain/repositories/gestor.repository';
import { Tokens } from '../../domain/ports/tokens';
import { CifradorBcrypt } from '../../infrastructure/adapters/cifrador.bcrypt';
import { SesionController } from './sesion.controller';
import { SesionGuard } from '../guards/sesion.guard';
import { TokensJwt } from '../../infrastructure/adapters/tokens.jwt';

const credenciales = { email: 'bicis@murcia.es', password: 'Clave-segura-2026' };
const limites = { maxEstaciones: 10, maxBicicletas: 100, maxAnclajesPorEstacion: 10 };

describe('API /sesion', () => {
  let app: INestApplication;
  let passwordHash: string;

  beforeAll(async () => {
    process.env.JWT_SECRET = 'secreto-solo-para-pruebas-de-32-caracteres';
    passwordHash = await hash(credenciales.password, 4);
  });

  beforeEach(async () => {
    const gestor = {
      id: 'g1',
      nombre: 'Ayuntamiento de Murcia',
      nif: 'P3003000C',
      email: credenciales.email,
      plan: 'BASICO',
      passwordHash,
    };
    const modulo = await Test.createTestingModule({
      controllers: [SesionController],
      providers: [
        SesionService,
        SesionGuard,
        { provide: Cifrador, useClass: CifradorBcrypt },
        { provide: Tokens, useClass: TokensJwt },
        { provide: ControlIntentos, useFactory: () => new ControlIntentos() },
        {
          provide: GestorRepository,
          useValue: {
            buscarPorEmail: async (email: string) => (email === gestor.email ? gestor : null),
          },
        },
        {
          provide: GestoresService,
          useValue: {
            consultar: async () => ({ isLeft: () => false, value: { gestor, plan: limites } }),
          },
        },
      ],
    }).compile();
    app = modulo.createNestApplication();
    await app.init();
  });

  afterEach(() => app.close());

  const iniciar = (datos: object) => request(app.getHttpServer()).post('/sesion').send(datos);

  it('entrega una cookie protegida que da acceso a los datos propios', async () => {
    const respuesta = await iniciar(credenciales).expect(200);
    const cookie = respuesta.headers['set-cookie'][0];

    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/SameSite=Strict/);
    expect(JSON.stringify(respuesta.body)).not.toContain(passwordHash);

    const perfil = await request(app.getHttpServer())
      .get('/sesion')
      .set('Cookie', cookie)
      .expect(200);
    expect(perfil.body).toMatchObject({ nif: 'P3003000C', limites });
  });

  it.each([
    ['contraseña errónea', { ...credenciales, password: 'Otra-clave-2026' }],
    ['correo desconocido', { ...credenciales, email: 'nadie@murcia.es' }],
    ['campos vacíos', {}],
  ])('rechaza con el mismo mensaje: %s', async (_caso, datos) => {
    const respuesta = await iniciar(datos).expect(401);

    expect(respuesta.body.message).toBe('Credenciales no válidas');
    expect(respuesta.headers['set-cookie']).toBeUndefined();
  });

  it('bloquea tras cinco intentos fallidos', async () => {
    for (let i = 0; i < 5; i++) {
      await iniciar({ ...credenciales, password: 'mal' }).expect(401);
    }

    await iniciar(credenciales).expect(429);
  });

  it.each(['', 'sesion=inventado'])('no deja pasar sin una sesión válida (%s)', async (cookie) => {
    await request(app.getHttpServer()).get('/sesion').set('Cookie', cookie).expect(401);
  });
});

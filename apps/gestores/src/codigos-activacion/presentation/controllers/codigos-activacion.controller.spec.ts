import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { CodigosActivacionService } from '../../application/services/codigos-activacion.service';
import { CodigoActivacion } from '../../domain/entities/codigo-activacion';
import { CodigoActivacionRepository } from '../../domain/repositories/codigo-activacion.repository';
import { Tokens } from '../../../sesion/domain/ports/tokens';
import { CodigosActivacionController } from './codigos-activacion.controller';
import { SesionGuard } from '../../../sesion/presentation/guards/sesion.guard';
import { TokensJwt } from '../../../sesion/infrastructure/adapters/tokens.jwt';

class CodigosEnMemoria extends CodigoActivacionRepository {
  readonly guardados: CodigoActivacion[] = [];
  // Cuántas veces seguidas se simula que el código ya existe.
  repetidos = 0;

  async crear(codigo: CodigoActivacion) {
    if (this.repetidos > 0) {
      this.repetidos--;
      return false;
    }
    this.guardados.push(codigo);
    return true;
  }

  async listarDe(gestorId: string) {
    return this.guardados.filter((c) => c.gestorId === gestorId);
  }

  async reservar(): Promise<never> {
    throw new Error('Método no implementado en este repositorio de pruebas');
  }

  async confirmar(): Promise<never> {
    throw new Error('Método no implementado en este repositorio de pruebas');
  }

  async liberar(): Promise<never> {
    throw new Error('Método no implementado en este repositorio de pruebas');
  }
}

describe('API /codigos-activacion', () => {
  let app: INestApplication;
  let repositorio: CodigosEnMemoria;
  const cookies: Record<string, string> = {};

  beforeAll(() => {
    process.env.JWT_SECRET = 'secreto-solo-para-pruebas-de-32-caracteres';
  });

  beforeEach(async () => {
    repositorio = new CodigosEnMemoria();
    const modulo = await Test.createTestingModule({
      controllers: [CodigosActivacionController],
      providers: [
        CodigosActivacionService,
        SesionGuard,
        { provide: Tokens, useClass: TokensJwt },
        { provide: CodigoActivacionRepository, useValue: repositorio },
      ],
    }).compile();
    app = modulo.createNestApplication();
    await app.init();
    for (const id of ['g1', 'g2']) {
      cookies[id] = `sesion=${await modulo.get<Tokens>(Tokens).emitir(id)}`;
    }
  });

  afterEach(() => app.close());

  const generar = (gestorId: string) =>
    request(app.getHttpServer()).post('/codigos-activacion').set('Cookie', cookies[gestorId]);

  it('genera un código activo a nombre del gestor de la sesión', async () => {
    const respuesta = await generar('g1').expect(201);

    expect(respuesta.body).toMatchObject({ gestorId: 'g1', estado: 'ACTIVO' });
    expect(respuesta.body.codigo).toHaveLength(10);
  });

  it('ignora un gestorId enviado en el cuerpo', async () => {
    const respuesta = await generar('g1').send({ gestorId: 'g2' }).expect(201);

    expect(respuesta.body.gestorId).toBe('g1');
  });

  it('prueba con otro código si el primero ya existe', async () => {
    repositorio.repetidos = 1;

    await generar('g1').expect(201);

    expect(repositorio.guardados).toHaveLength(1);
  });

  it('responde 409 si no consigue un código único', async () => {
    repositorio.repetidos = 5;

    await generar('g1').expect(409);

    expect(repositorio.guardados).toHaveLength(0);
  });

  it('cada gestor consulta solo sus códigos', async () => {
    const propio = await generar('g1').expect(201);
    await generar('g2').expect(201);

    const respuesta = await request(app.getHttpServer())
      .get('/codigos-activacion')
      .set('Cookie', cookies.g1)
      .expect(200);

    expect(respuesta.body).toEqual([propio.body]);
  });

  it.each(['', 'sesion=inventado'])('responde 401 sin una sesión válida (%s)', async (cookie) => {
    const servidor = app.getHttpServer();

    await request(servidor).post('/codigos-activacion').set('Cookie', cookie).expect(401);
    await request(servidor).get('/codigos-activacion').set('Cookie', cookie).expect(401);
  });
});

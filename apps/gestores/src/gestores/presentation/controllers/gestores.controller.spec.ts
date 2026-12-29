import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { GestoresService } from '../../application/services/gestores.service';
import { Cifrador } from '../../../sesion/domain/ports/cifrador';
import { Correo } from '../../domain/ports/correo';
import { Gestor } from '../../domain/entities/gestor';
import { GestorRepository } from '../../domain/repositories/gestor.repository';
import { Plan } from '../../domain/entities/plan';
import { PlanRepository } from '../../domain/repositories/plan.repository';
import { GestoresController } from './gestores.controller';

class GestoresEnMemoria extends GestorRepository {
  private readonly gestores: Gestor[] = [];

  async crear(gestor: Gestor) {
    if (this.gestores.some((g) => g.nif === gestor.nif || g.email === gestor.email)) return false;
    this.gestores.push(gestor);
    return true;
  }

  async buscar(id: string) {
    return this.gestores.find((g) => g.id === id) ?? null;
  }

  async buscarPorEmail(email: string) {
    return this.gestores.find((g) => g.email === email) ?? null;
  }

  async listar() {
    return this.gestores;
  }

  async activar(invitacionHash: string, passwordHash: string) {
    const gestor = this.gestores.find((g) => g.invitacionHash === invitacionHash);
    if (!gestor) return false;
    Object.assign(gestor, { passwordHash, invitacionHash: null, invitacionCaduca: null });
    return true;
  }
}

const limites = { maxEstaciones: 10, maxBicicletas: 100, maxAnclajesPorEstacion: 10 };
const alta = { nombre: 'Ayuntamiento de Murcia', nif: 'P3003000C', email: 'bicis@murcia.es' };

describe('API /gestores', () => {
  let app: INestApplication;
  let plan: Plan | null;
  const enviarInvitacion = jest.fn();

  beforeEach(async () => {
    enviarInvitacion.mockReset();
    plan = Plan.definirBasico(limites).value as Plan;
    const modulo = await Test.createTestingModule({
      controllers: [GestoresController],
      providers: [
        GestoresService,
        { provide: GestorRepository, useClass: GestoresEnMemoria },
        { provide: PlanRepository, useValue: { buscarBasico: async () => plan } },
        { provide: Cifrador, useValue: { cifrar: async () => 'cifrada' } },
        { provide: Correo, useValue: { enviarInvitacion } },
      ],
    }).compile();
    app = modulo.createNestApplication();
    await app.init();
  });

  afterEach(() => app.close());

  const darDeAlta = (datos: object) => request(app.getHttpServer()).post('/gestores').send(datos);
  const crearPassword = (datos: object) =>
    request(app.getHttpServer()).post('/gestores/password').send(datos);
  const tokenEnviado = (): string => enviarInvitacion.mock.calls[0][2].split('#')[1];

  it('crea el gestor con los límites del plan y envía el correo', async () => {
    const respuesta = await darDeAlta(alta).expect(201);

    expect(respuesta.body).toMatchObject({ nif: 'P3003000C', limites, correoEnviado: true });
    expect(enviarInvitacion).toHaveBeenCalledWith(alta.email, alta.nombre, expect.any(String));
    expect(JSON.stringify(respuesta.body)).not.toContain(tokenEnviado());
  });

  it('mantiene el alta y avisa si el correo falla', async () => {
    enviarInvitacion.mockRejectedValue(new Error('sin servidor'));

    const respuesta = await darDeAlta(alta).expect(201);

    expect(respuesta.body.correoEnviado).toBe(false);
  });

  it('el enlace permite crear la contraseña una sola vez', async () => {
    await darDeAlta(alta).expect(201);
    const datos = { token: tokenEnviado(), password: 'Clave-segura-2026' };

    await crearPassword(datos).expect(204);
    await crearPassword(datos).expect(400);
  });

  it('rechaza un token inventado', async () => {
    await crearPassword({ token: 'inventado', password: 'Clave-segura-2026' }).expect(400);
  });

  it.each([
    ['NIF/CIF', { email: 'otro@murcia.es' }],
    ['email', { nif: 'B12345678' }],
  ])('rechaza un %s repetido', async (_campo, cambios) => {
    await darDeAlta(alta).expect(201);

    await darDeAlta({ ...alta, ...cambios }).expect(409);
  });

  it('responde 400 con datos no válidos', async () => {
    await darDeAlta({}).expect(400);
  });

  it('no permite altas si el Plan Básico no está definido', async () => {
    plan = null;

    await darDeAlta(alta).expect(404);
  });
});

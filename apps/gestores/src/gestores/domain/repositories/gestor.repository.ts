import { Gestor } from '../entities/gestor';

export abstract class GestorRepository {
  // Devuelve false si ya hay un gestor con ese NIF/CIF o email.
  abstract crear(gestor: Gestor): Promise<boolean>;
  abstract buscar(id: string): Promise<Gestor | null>;
  abstract buscarPorEmail(email: string): Promise<Gestor | null>;
  abstract listar(): Promise<Gestor[]>;
  // Guarda la contraseña y gasta la invitación. Devuelve false si no existe o ha caducado.
  abstract activar(invitacionHash: string, passwordHash: string): Promise<boolean>;
}

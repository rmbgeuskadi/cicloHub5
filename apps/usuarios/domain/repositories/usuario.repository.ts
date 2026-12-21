import { Usuario } from '../entities/usuario';

export abstract class UsuarioRepository {
  abstract crear(usuario: Usuario): Promise<boolean>;
  abstract buscarPorEmail(email: string): Promise<Usuario | null>;
}

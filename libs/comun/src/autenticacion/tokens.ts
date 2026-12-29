// Puerto de los tokens de sesión.
export abstract class Tokens {
  abstract emitir(gestorId: string): Promise<string>;
  // Devuelve el identificador del gestor, o null si el token no vale o ha caducado.
  abstract leer(token: string): Promise<string | null>;
}

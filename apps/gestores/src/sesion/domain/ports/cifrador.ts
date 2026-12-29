// Puerto para guardar las contraseñas sin texto plano.
export abstract class Cifrador {
  abstract cifrar(password: string): Promise<string>;
  abstract comparar(password: string, hash: string): Promise<boolean>;
}

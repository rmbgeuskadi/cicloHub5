const MAXIMO = 5;
const BLOQUEO_MS = 15 * 60 * 1000;

// Frena la fuerza bruta. Se guarda en memoria: vale mientras haya una sola instancia.
export class ControlIntentos {
  private readonly intentos = new Map<string, { total: number; desde: number }>();

  constructor(private readonly ahora: () => number = Date.now) {}

  // Cuenta el intento antes de comprobar la contraseña, para que no se cuelen peticiones a la vez.
  permitir(clave: string): boolean {
    const previo = this.intentos.get(clave);
    const vigente = previo && this.ahora() - previo.desde < BLOQUEO_MS ? previo : undefined;
    if (vigente && vigente.total >= MAXIMO) return false;
    this.intentos.set(clave, {
      total: (vigente?.total ?? 0) + 1,
      desde: vigente?.desde ?? this.ahora(),
    });
    return true;
  }

  olvidar(clave: string): void {
    this.intentos.delete(clave);
  }
}

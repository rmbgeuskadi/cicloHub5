import { DomainError, Either, left, right, validacion } from '@app/comun';

export interface LimitesPlan {
  maxEstaciones: number;
  maxBicicletas: number;
  maxAnclajesPorEstacion: number;
}

const CAMPOS = ['maxEstaciones', 'maxBicicletas', 'maxAnclajesPorEstacion'] as const;

export class Plan implements LimitesPlan {
  private constructor(
    readonly id: 'BASICO',
    readonly maxEstaciones: number,
    readonly maxBicicletas: number,
    readonly maxAnclajesPorEstacion: number,
  ) {}

  static definirBasico(limites: Partial<LimitesPlan>): Either<DomainError, Plan> {
    const erroneos = CAMPOS.filter((campo) => !esEnteroPositivo(limites[campo]));
    if (erroneos.length > 0) {
      return left(validacion(`Deben ser enteros mayores que 0: ${erroneos.join(', ')}`));
    }
    const { maxEstaciones, maxBicicletas, maxAnclajesPorEstacion } = limites as LimitesPlan;
    return right(new Plan('BASICO', maxEstaciones, maxBicicletas, maxAnclajesPorEstacion));
  }
}

function esEnteroPositivo(valor: unknown): boolean {
  return Number.isInteger(valor) && (valor as number) > 0;
}

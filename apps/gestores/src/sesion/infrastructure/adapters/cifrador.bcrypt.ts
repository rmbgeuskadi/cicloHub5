import { Injectable } from '@nestjs/common';
import { compare, hash } from 'bcryptjs';
import { Cifrador } from '../../domain/ports/cifrador';

@Injectable()
export class CifradorBcrypt extends Cifrador {
  cifrar(password: string): Promise<string> {
    return hash(password, 10);
  }

  comparar(password: string, resumen: string): Promise<boolean> {
    return compare(password, resumen);
  }
}

import { Injectable } from '@nestjs/common';
import { hash } from 'bcryptjs';
import { Cifrador } from '../../domain/ports/cifrador';

@Injectable()
export class CifradorBcrypt extends Cifrador {
  async cifrar(password: string): Promise<string> {
    return hash(password, 12);
  }
}

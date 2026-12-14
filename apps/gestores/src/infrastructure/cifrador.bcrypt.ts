import { Injectable } from '@nestjs/common';
import { hash } from 'bcryptjs';
import { Cifrador } from '../domain/cifrador';

@Injectable()
export class CifradorBcrypt extends Cifrador {
  cifrar(password: string): Promise<string> {
    return hash(password, 10);
  }
}

import { Injectable } from '@nestjs/common';
import { createTransport } from 'nodemailer';
import { Correo } from '../../domain/ports/correo';

// En desarrollo envía a Mailpit (docker compose), que no entrega nada fuera del equipo.
@Injectable()
export class CorreoSmtp extends Correo {
  private readonly transporte = createTransport({
    host: process.env.SMTP_HOST ?? '127.0.0.1',
    port: Number(process.env.SMTP_PORT ?? 1025),
    connectionTimeout: 5000,
  });

  async enviarInvitacion(email: string, nombre: string, enlace: string): Promise<void> {
    await this.transporte.sendMail({
      from: 'CicloHub <no-responder@ciclohub.local>',
      to: email,
      subject: 'Crea tu contraseña de CicloHub / Create your CicloHub password',
      text: [
        `Hola, ${nombre}. Crea tu contraseña en este enlace (caduca en 24 horas):`,
        `Hello. Create your password using this link (it expires in 24 hours):`,
        '',
        enlace,
      ].join('\n'),
    });
  }
}

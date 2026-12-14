// Puerto de envío de correo: la infraestructura decide cómo se envía.
export abstract class Correo {
  abstract enviarInvitacion(email: string, nombre: string, enlace: string): Promise<void>;
}

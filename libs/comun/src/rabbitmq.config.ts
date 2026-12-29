export function uriRabbitMQ(): string {
  const usuario = process.env.RABBITMQ_USER;
  const clave = process.env.RABBITMQ_PASSWORD;

  if (!usuario || !clave) {
    throw new Error('Define las credenciales de RabbitMQ en .env');
  }

  const host = process.env.RABBITMQ_HOST ?? '127.0.0.1';
  const puerto = process.env.RABBITMQ_PORT ?? '5672';

  return `amqp://${encodeURIComponent(usuario)}:${encodeURIComponent(clave)}@${host}:${puerto}`;
}

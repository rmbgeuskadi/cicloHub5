# Revisión de seguridad del inicio de sesión (SCRUM-58)

Revisión del código frente a las categorías del OWASP Top 10:2025 que afectan a esta historia. No
sustituye a un análisis con herramientas ni a una prueba de intrusión.

## Cubierto

| Categoría                      | Medida                                                               |
| ------------------------------ | -------------------------------------------------------------------- |
| A01 Control de acceso          | `/sesion` exige sesión y toma el gestor del token, no de la petición |
| A04 Fallos criptográficos      | Contraseñas con bcrypt; token firmado (HS256) que caduca en 1 hora   |
| A05 Inyección                  | Consultas parametrizadas con TypeORM; la pantalla usa `textContent`  |
| A07 Fallos de autenticación    | Mensaje genérico, bloqueo tras 5 intentos y contraseña exigente      |
| A09 Registro y alertas         | Se registran los inicios de sesión fallidos, sin contraseñas         |
| A02 Configuración de seguridad | No arranca sin un `JWT_SECRET` de 32 caracteres                      |

La cookie de sesión es `HttpOnly` y `SameSite=Strict`, y `Secure` en producción.

## Pendiente

| Riesgo                                                                   | Cuándo abordarlo                   |
| ------------------------------------------------------------------------ | ---------------------------------- |
| El alta, el listado y la consulta de gestores y el plan no exigen sesión | Login del administrador            |
| No se puede cerrar la sesión ni revocar un token antes de que caduque    | SCRUM-59                           |
| El bloqueo se guarda en memoria: se pierde al reiniciar                  | Al haber varias instancias         |
| Sin HTTPS ni cabeceras de seguridad                                      | Despliegue                         |
| Las tablas se crean solas en desarrollo; faltan migraciones              | Antes de producción                |
| `npm audit` avisa de vulnerabilidades moderadas en dependencias (A03)    | Revisar en la integración continua |

# CicloHub

[![CI](https://github.com/rmbgeuskadi/cicloHub5/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/rmbgeuskadi/cicloHub5/actions/workflows/ci.yml)

Plataforma SaaS de gestión de préstamos de bicicletas para gestores (ayuntamientos, entidades urbanísticas).
Proyecto común del Máster en Ingeniería del Software (MISum).

## Estructura

```
apps/        Microservicios NestJS, API Gateway y frontend
libs/        Código compartido (eventos, DTOs, tipos)
database/    Scripts y esquemas de las bases de datos
requests/    Ficheros .rest para probar los endpoints
tests/       Pruebas e2e (Cypress) y de rendimiento (JMeter)
docs/        Documentación por asignatura (se publica en GitHub Pages)
.github/     Workflows de CI/CD, plantillas y CODEOWNERS
```

## Requisitos

- Git
- Node.js 22 LTS
- Docker Desktop

## Estado actual

Actualmente existen los siguientes componentes:

- **API Gateway:** endpoint de comprobación `GET /health`.
- **Gestores:** gestión de planes, gestores, sesiones, estaciones y códigos de activación.
- **Usuarios:** registro de usuarios mediante los códigos de activación generados por los gestores.
- **Bicicletas:** registro, consulta y asignación de bicicletas a estaciones, con histórico de eventos.

Los microservicios utilizan **PostgresSQL** y **MongoDB** para la persistencia de datos. La comunicación entre usuarios y gestores se realiza mediante HTTP, mientras que gestores y bicicletas se comunican mediante eventos asíncronos con **RabbitMQ**.

## Puesta en marcha

```bash
git clone https://github.com/rmbgeuskadi/cicloHub5.git
cd cicloHub5
npm install
cp .env.example .env # y ajusta los valores
docker compose up -d --wait
```

Desde tres terminales independientes:

```bash
npm start                 # API Gateway: http://localhost:3000
npm run start:gestores    # Gestores: http://localhost:3003
npm run start:usuarios    # Usuarios: http://localhost:3004
```

Los hooks se activan solos con `npm install`: formatean el código en cada commit
y validan que el mensaje siga Conventional Commits.

Comprobación: http://localhost:3000/health debe responder `{"status":"UP"}`.

## Docker

Con Docker Desktop abierto, desde la raíz del repositorio:

```bash
docker build -f apps/api-gateway/Dockerfile -t api-gateway .
docker run -d --name api-gateway -p 3000:3000 api-gateway
docker ps                   # a los pocos segundos debe aparecer (healthy)
docker rm -f api-gateway    # para borrarlo
```

## Infraestructura de desarrollo

PostgreSQL, MongoDB, RabbitMQ y Mailpit se levantan con Docker Compose. Antes hay que tener el fichero `.env` (ver _Puesta en marcha_).

```bash
docker compose up -d --wait   # arranca y espera a que estén sanas
docker compose ps             # debe aparecer (healthy)
docker compose down           # las para; los datos se conservan
docker compose down -v        # las para y BORRA los datos
```

| Base de datos | Dirección         | Credenciales en `.env`                                     |
| ------------- | ----------------- | ---------------------------------------------------------- |
| PostgreSQL    | `localhost:5433`  | `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`        |
| MongoDB       | `localhost:27018` | `MONGO_INITDB_ROOT_USERNAME`, `MONGO_INITDB_ROOT_PASSWORD` |

RabbitMQ permite el intercambio de eventos entre los microservicios. Su configuración se establece mediante las variables `RABBITMQ_HOST`, `RABBITMQ_PORT`, `RABBITMQ_USER` y `RABBITMQ_PASSWORD` del fichero `.env`.

En desarrollo, RabbitMQ está disponible en `localhost:5672` y su interfaz de administración en http://localhost:15672.

## Microservicio de gestores

Con las bases de datos arrancadas:

```bash
npm run start:gestores   # http://localhost:3003
```

| Método | Ruta             | Qué hace                                             |
| ------ | ---------------- | ---------------------------------------------------- |
| `PUT`  | `/planes/basico` | Define los límites del Plan Básico (400 si no valen) |
| `GET`  | `/planes/basico` | Consulta el plan (404 si todavía no está definido)   |

Pantalla de definición y consulta del plan, en español e inglés:
http://localhost:3003/plan-basico.html

Peticiones de ejemplo en `requests/planes.rest`. Todavía no hay login, así que no se comprueba que
quien llama sea el administrador.

### Alta de gestores

| Método | Ruta                 | Qué hace                                                   |
| ------ | -------------------- | ---------------------------------------------------------- |
| `POST` | `/gestores`          | Da de alta un gestor con el Plan Básico (409 si ya existe) |
| `POST` | `/gestores/password` | Crea la contraseña con el token del correo                 |
| `GET`  | `/gestores`          | Lista los gestores                                         |
| `GET`  | `/gestores/:id`      | Consulta un gestor y sus límites                           |

Pantalla: http://localhost:3003/alta-gestor.html · Ejemplos: `requests/gestores.rest`.

Al dar de alta un gestor se le envía un enlace para crear su contraseña. En desarrollo no sale ningún
correo: se ven en el buzón de pruebas, http://localhost:8025 (`docker compose up -d --wait`).

### Inicio de sesión del gestor

| Método | Ruta      | Qué hace                                                     |
| ------ | --------- | ------------------------------------------------------------ |
| `POST` | `/sesion` | Inicia sesión (401 si no vale, 429 tras 5 intentos fallidos) |
| `GET`  | `/sesion` | Datos y límites del gestor de la sesión                      |

Pantalla: http://localhost:3003/acceso.html. Hace falta `JWT_SECRET` en `.env`. Revisión de seguridad
en `docs/calidad/revision-seguridad-login.md`.

### Estaciones

| Método | Ruta          | Qué hace                                                           |
| ------ | ------------- | ------------------------------------------------------------------ |
| `POST` | `/estaciones` | Registra una estación del gestor de la sesión (400, 401, 404, 409) |
| `GET`  | `/estaciones` | Lista solo las estaciones del gestor de la sesión                  |
| `GET`  | `/estaciones` | Lista las estaciones del gestor con sus anclajes libres y ocupados |

Pantalla: http://localhost:3003/estaciones.html (hay que iniciar sesión antes). El mapa usa OpenStreetMap y su buscador Nominatim: el navegador les envía la dirección o las coordenadas que se buscan, solo cuando se pulsa «Buscar en el mapa» o se hace clic en el mapa.

La capacidad no puede superar los anclajes por estación del plan. Modelo en `docs/arquitectura-datos/modelo-estaciones.md`.

La ocupación se actualiza mediante los eventos de asignación publicados por el microservicio de bicicletas. La consulta devuelve los atributos `anclajesOcupados` y `anclajesLibres`.

## Microservicio de bicicletas

Con la infraestructura de desarrollo arrancada:

```bash
npm run start:bicicletas # http://localhost:3005
```

El microservicio de bicicletas gestiona el registro, la consulta y la asignación de bicicletas a
estaciones. Los endpoints también están disponibles a través del microservicio de gestores
(`http://localhost:3003`) para mantener la compatibilidad con las pantallas existentes.

| Método | Ruta                         | Qué hace                                                         |
| ------ | ---------------------------- | ---------------------------------------------------------------- |
| `POST` | `/bicicletas`                | Da de alta una bicicleta del gestor de la sesión                 |
| `GET`  | `/bicicletas`                | Lista solo las bicicletas del gestor de la sesión                |
| `POST` | `/bicicletas/:id/asignacion` | Asigna una bicicleta disponible a una estación con espacio libre |

Pantalla de registro y consulta: http://localhost:3003/bicicletas.html (hay que iniciar sesión
antes).

Las bicicletas se almacenan en **MongoDB**, con su estado, ubicación actual e histórico de eventos.
Cada bicicleta se asigna al primer anclaje libre de la estación seleccionada.

La asignación se rechaza si la bicicleta o la estación no existen para el gestor de la sesión (404), si los datos son incorrectos (400) o si la estación está llena (409).

Peticiones de ejemplo en `requests/bicicletas.rest`. Modelo de datos en
`docs/arquitectura-datos/modelo-bicicletas.md`.

### Comunicación mediante RabbitMQ

Los microservicios intercambian los siguientes eventos:

- `estacion.registrada`: gestores comunica el registro de una estación al microservicio de bicicletas.
- `bicicleta.asignada`: bicicletas comunica una asignación para que gestores actualice la ocupación de la estación.

Las estaciones se almacenan en PostgreSQL y el microservicio de bicicletas mantiene una proyección local en MongoDB para realizar las asignaciones.

Para sincronizar datos existentes creados antes de incorporar la comunicación por eventos:

```bash
npm run sincronizar:estaciones
npm run sincronizar:ocupaciones
```

Estos comandos deben ejecutarse con RabbitMQ y el microservicio receptor arrancados, sobre las bases de datos del mismo entorno y sin modificaciones concurrentes de los datos que se están sincronizando.

### Códigos de activación

| Método | Ruta                  | Qué hace                                                       |
| ------ | --------------------- | -------------------------------------------------------------- |
| `POST` | `/codigos-activacion` | Genera un código de activación asociado al gestor de la sesión |
| `GET`  | `/codigos-activacion` | Lista los códigos de activación del gestor de la sesión        |

Los códigos son de un solo uso y pueden encontrarse en estado `ACTIVO`, `RESERVADO` o `USADO`. Es necesario iniciar sesión como gestor para generarlos y consultarlos.

## Microservicio de usuarios

Con las bases de datos, el microservicio de gestores y el API Gateway arrancados:

```bash
npm run start:usuarios
```

El microservicio de usuarios escucha en el puerto 3004. Las peticiones de registro se realizan a través del API Gateway.

| Método | Ruta                 | Qué hace                                                                    |
| ------ | -------------------- | --------------------------------------------------------------------------- |
| `POST` | `/usuarios/registro` | Registra un usuario mediante un código de activación válido (201, 400, 409) |

URL: http://localhost:3000/usuarios/registro

El registro comprueba los datos personales, la contraseña, el consentimiento, la disponibilidad del email y la validez del código de activación.
El usuario queda asociado al gestor que generó el código.

La contraseña se almacena mediante un hash bcrypt en PostgreSQL.
El código de activación no puede reutilizarse tras completar el registro.

### Configuración

Variables de entorno necesarias para la comunicación entre microservicios:

| Variable                 | Descripción                                              |
| ------------------------ | -------------------------------------------------------- |
| `GESTORES_URL`           | Dirección del microservicio de gestores                  |
| `USUARIOS_URL`           | Dirección del microservicio de usuarios                  |
| `USUARIOS_PORT`          | Puerto del microservicio de usuarios                     |
| `INTERNAL_SERVICE_TOKEN` | Token compartido para autenticar las peticiones internas |

El token interno se puede generar mediante:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

El token debe incluirse en `.env`, que no debe subirse al repositorio.

### Pruebas de registro

Las peticiones de ejemplo se encuentran en `requests/usuarios.rest`.

Para las pruebas manuales de integración se utiliza una base de datos independiente (`ciclohub_test`), configurando la variable de entorno `POSTGRES_DB` antes de iniciar gestores y usuarios. De esta forma no se modifica la base de datos habitual.

## Comandos

| Comando                           | Qué hace                                                          |
| --------------------------------- | ----------------------------------------------------------------- |
| `npm start`                       | Arranca el gateway y recarga al guardar                           |
| `npm run start:gestores`          | Arranca el microservicio de gestores                              |
| `npm run start:usuarios`          | Arranca el microservicio de usuarios                              |
| `npm run start:bicicletas`        | Arranca el microservicio de bicicletas                            |
| `npm run test:integration`        | Pruebas con la base de datos arrancada                            |
| `npm test`                        | Ejecuta las pruebas con Jest                                      |
| `npm run build`                   | Compila el API Gateway y los microservicios en `dist/`            |
| `npm run format`                  | Formatea el código con Prettier                                   |
| `npm run format:check`            | Comprueba el formato, sin modificar                               |
| `npm run sincronizar:estaciones`  | Publica las estaciones existentes para sincronizar su proyección  |
| `npm run sincronizar:ocupaciones` | Publica las asignaciones existentes para sincronizar la ocupación |

## Integración y entrega continua

| Workflow      | Cuándo se ejecuta            | Qué hace                                                  |
| ------------- | ---------------------------- | --------------------------------------------------------- |
| `ci.yml`      | En cada PR y en `main`       | Formato y commits → tests, bases de datos, build e imagen |
| `release.yml` | En `main` y en tags `v*.*.*` | Publica la imagen del gateway en GHCR                     |

## Cómo contribuir

Lee [CONTRIBUTING.md](CONTRIBUTING.md).

## Equipo

| Nombre                     | Usuario GitHub      |
| -------------------------- | ------------------- |
| Roxana María Bareiro Godoy | @rmbgeuskadi        |
| Guillermo López Fuentes    | @guillermolfuentes  |
| Olga Teresa Yanes Paredes  | @OlgaTYP            |
| María Ballester Martínez   | @mariaballesteer    |
| Lucía Olmos Martínez       | @luciaolmosmartinez |

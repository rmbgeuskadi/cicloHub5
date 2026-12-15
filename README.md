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

De momento existen un **API Gateway mínimo** con `GET /health` y las bases de datos **PostgreSQL** y
**MongoDB** para desarrollo, y el primer microservicio, **gestores**, que permite definir el Plan Básico.

## Puesta en marcha

```bash
git clone https://github.com/rmbgeuskadi/cicloHub5.git
cd cicloHub5
npm install          # instala dependencias y activa los hooks (Husky) automáticamente
cp .env.example .env # y ajusta los valores
npm start            # arranca el gateway en modo desarrollo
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

## Bases de datos

PostgreSQL y MongoDB se levantan con Docker Compose. Antes hay que tener el fichero `.env` (ver
_Puesta en marcha_).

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

### Bicicletas

| Método | Ruta          | Qué hace                                                         |
| ------ | ------------- | ---------------------------------------------------------------- |
| `POST` | `/bicicletas` | Da de alta una bicicleta del gestor de la sesión (400, 401, 409) |
| `GET`  | `/bicicletas` | Lista solo las bicicletas del gestor de la sesión                |

Pantalla: http://localhost:3003/bicicletas.html (hay que iniciar sesión antes).

Las bicicletas se guardan en **MongoDB** (código único por gestor), con su estado y su histórico de
eventos. Modelo en `docs/arquitectura-datos/modelo-bicicletas.md`.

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

Pantalla: http://localhost:3003/estaciones.html (hay que iniciar sesión antes). El mapa usa
OpenStreetMap y su buscador Nominatim: el navegador les envía la dirección o las coordenadas que se
buscan, solo cuando se pulsa «Buscar en el mapa» o se hace clic en el mapa.

La capacidad no puede superar los anclajes por estación del plan. Modelo en
`docs/arquitectura-datos/modelo-estaciones.md`.

## Comandos

| Comando                    | Qué hace                                |
| -------------------------- | --------------------------------------- |
| `npm start`                | Arranca el gateway y recarga al guardar |
| `npm run start:gestores`   | Arranca el microservicio de gestores    |
| `npm run test:integration` | Pruebas con la base de datos arrancada  |
| `npm test`                 | Ejecuta las pruebas con Jest            |
| `npm run build`            | Compila en `dist/`                      |
| `npm run format`           | Formatea el código con Prettier         |
| `npm run format:check`     | Comprueba el formato, sin modificar     |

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

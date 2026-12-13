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

De momento existen un _API Gateway mínimo_ con GET /health y una base de datos _PostgreSQL_
para desarrollo. Los microservicios se irán añadiendo en siguientes PR.

## Puesta en marcha

```bash
git clone https://github.com/rmbgeuskadi/cicloHub5.git
cd cicloHub5
npm install          # instala dependencias y activa los hooks (Husky) automáticamente
cp .env.example .env # y ajusta los valores
npm start            # arranca el gateway en modo desarrollo
```

Los hooks se activan solos con npm install: formatean el código en cada commit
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

## Base de datos

PostgreSQL se levanta con Docker Compose. Antes hay que tener el fichero .env (ver Puesta en marcha).

```bash
docker compose up -d --wait   # arranca y espera a que esté sana
docker compose ps             # debe aparecer (healthy)
docker compose down           # la para; los datos se conservan
docker compose down -v        # la para y BORRA los datos
```

Conexión desde el equipo: localhost:5433, con la base de datos, usuario y contraseña de .env.

## Comandos

| Comando                | Qué hace                                |
| ---------------------- | --------------------------------------- |
| `npm start`            | Arranca el gateway y recarga al guardar |
| `npm test`             | Ejecuta las pruebas con Jest            |
| `npm run build`        | Compila en `dist/`                      |
| `npm run format`       | Formatea el código con Prettier         |
| `npm run format:check` | Comprueba el formato, sin modificar     |

## Integración y entrega continua

| Workflow      | Cuándo se ejecuta            | Qué hace                                                 |
| ------------- | ---------------------------- | -------------------------------------------------------- |
| `ci.yml`      | En cada PR y en `main`       | Formato y commits → tests, base de datos, build e imagen |
| `release.yml` | En `main` y en tags `v*.*.*` | Publica la imagen del gateway en GHCR                    |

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

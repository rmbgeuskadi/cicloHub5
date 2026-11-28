# CicloHub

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

## Puesta en marcha

```bash
git clone https://github.com/rmbgeuskadi/cicloHub5.git
cd cicloHub5
npm install          # instala dependencias y activa los hooks (Husky) automáticamente
cp .env.example .env # y ajusta los valores
```

Los hooks se activan solos con `npm install`: formatean el código en cada commit
y validan que el mensaje siga Conventional Commits.

## Cómo contribuir

Lee [CONTRIBUTING.md](CONTRIBUTING.md).

## Equipo

| Nombre | Usuario GitHub |
| ------ | -------------- |
|        | @rmbgeuskadi   |
|        |                |
|        |                |
|        |                |
|        |                |

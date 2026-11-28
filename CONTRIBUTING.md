# Guía de contribución

## Flujo de trabajo (GitHub Flow)

1. Crea o elige un issue (usa las plantillas: bug, mejora o historia de usuario).
2. Crea una rama corta desde `main` actualizado:
   ```bash
   git switch main && git pull
   git switch -c feat/nombre-corto
   ```
3. Haz commits pequeños y con significado.
4. Sube la rama y abre un Pull Request con la plantilla, enlazando el issue (`Closes #N`).
5. Espera la revisión, corrige en la misma rama y fusiona cuando se cumplan las reglas.

## Nombres de rama

`feat/`, `fix/`, `docs/`, `test/`, `refactor/`, `chore/`, `ci/` + descripción corta en minúsculas.

## Commits (Conventional Commits)

Formato: `tipo(ámbito): descripción en imperativo`

```
feat(rentals): añade límite de alquiler diario
fix(stations): impide cerrar una estación con bicis
ci: añade job de tests al pipeline
```

El ámbito suele ser el microservicio o área (`rentals`, `stations`, `users`, `web`, `docs`...).
El hook `commit-msg` rechaza los mensajes que no siguen el formato.

## Reglas de los Pull Requests

- Nadie hace push directo a `main`.
- Hacen falta **2 aprobaciones** de miembros del equipo (todos somos code owners).
- El pipeline de CI debe estar en verde.
- Todas las conversaciones deben quedar resueltas.
- Si se suben commits nuevos, las aprobaciones anteriores se descartan.
- Estrategia de fusión: **Squash and merge** (1 PR = 1 commit en `main`). La rama se borra al fusionar.

## Entorno de desarrollo

```bash
npm install
cp .env.example .env
```

El hook `pre-commit` formatea con Prettier los ficheros modificados.
Un hook se puede saltar con `--no-verify`, pero el CI lo volverá a comprobar.

## Uso de IA

Está permitido, pero hay que revisar y entender lo generado y declararlo en el PR
(herramienta y qué se le pidió). Los commits los hace siempre una persona del equipo con su nombre.

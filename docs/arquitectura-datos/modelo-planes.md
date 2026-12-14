# Modelo de datos de los planes (SCRUM-46)

Los planes se guardan en PostgreSQL, en la tabla `planes`.

| Columna                  | Tipo      | Restricciones            | Descripción               |
| ------------------------ | --------- | ------------------------ | ------------------------- |
| `id`                     | `varchar` | Clave primaria           | Tipo de plan (`BASICO`)   |
| `maxEstaciones`          | `int`     | Obligatorio, mayor que 0 | Estaciones por gestor     |
| `maxBicicletas`          | `int`     | Obligatorio, mayor que 0 | Bicicletas por gestor     |
| `maxAnclajesPorEstacion` | `int`     | Obligatorio, mayor que 0 | Anclajes en cada estación |

Valores del Plan Básico: 10 estaciones, 100 bicicletas y 10 anclajes por estación.

```mermaid
erDiagram
  PLAN {
    varchar id PK
    int maxEstaciones
    int maxBicicletas
    int maxAnclajesPorEstacion
  }
```

## Decisiones

- Hay una fila por tipo de plan, así que definirlo otra vez actualiza los límites.
- El Plan Premium (SCRUM-50) no tiene límites: habrá que permitir columnas vacías o añadir un indicador.
- El alta del gestor (SCRUM-45) guardará el plan que tiene asignado cada gestor.

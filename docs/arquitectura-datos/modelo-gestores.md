# Modelo de datos de los gestores (SCRUM-45)

Los gestores se guardan en PostgreSQL, en la tabla `gestores`.

| Columna            | Tipo          | Restricciones      | Descripción                        |
| ------------------ | ------------- | ------------------ | ---------------------------------- |
| `id`               | `uuid`        | Clave primaria     | Identificador del gestor           |
| `nombre`           | `varchar`     | Obligatorio        | Nombre del organismo               |
| `nif`              | `varchar`     | Obligatorio, único | NIF/CIF en mayúsculas, sin guiones |
| `email`            | `varchar`     | Obligatorio, único | Correo en minúsculas               |
| `plan`             | `varchar`     | Obligatorio        | Plan contratado (`BASICO`)         |
| `passwordHash`     | `varchar`     | Opcional           | Contraseña cifrada con bcrypt      |
| `invitacionHash`   | `varchar`     | Opcional           | Resumen SHA-256 del token enviado  |
| `invitacionCaduca` | `timestamptz` | Opcional           | Caducidad del enlace (24 horas)    |

```mermaid
erDiagram
  PLAN ||--o{ GESTOR : "se asigna a"
  GESTOR {
    uuid id PK
    varchar nombre
    varchar nif UK
    varchar email UK
    varchar plan
    varchar passwordHash
    varchar invitacionHash
    timestamptz invitacionCaduca
  }
```

## Decisiones

- El entorno independiente de cada gestor se basa en su `id`: estaciones y bicicletas lo llevarán.
- El gestor crea su contraseña con un enlace de un solo uso; el token no se guarda, solo su resumen.
- La unicidad la garantiza la base de datos, también si llegan dos altas a la vez.
- `plan` todavía no es clave foránea; se revisará con el Plan Premium (SCRUM-50).

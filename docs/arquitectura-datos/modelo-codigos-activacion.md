# Modelo de datos de los códigos de activación (SCRUM-35)

Los códigos de activación se guardan en PostgreSQL, en la tabla `codigos_activacion`.

| Columna    | Tipo          | Restricciones                   | Descripción                  |
| ---------- | ------------- | ------------------------------- | ---------------------------- |
| `codigo`   | `varchar(10)` | Clave primaria                  | Código que se da al usuario  |
| `gestorId` | `uuid`        | Obligatorio, indexado           | Gestor que lo ha generado    |
| `estado`   | `varchar`     | Obligatorio, `ACTIVO` o `USADO` | Si todavía se puede utilizar |
| `creadoEn` | `timestamptz` | Obligatorio                     | Fecha de creación            |

```mermaid
erDiagram
  GESTOR ||--o{ CODIGO_ACTIVACION : "genera"
  CODIGO_ACTIVACION {
    varchar codigo PK
    uuid gestorId
    varchar estado
    timestamptz creadoEn
  }
```

## Decisiones

- **Aislamiento entre gestores:** el `gestorId` sale siempre de la sesión, nunca de la petición, y
  la consulta filtra por él.
- **Código aleatorio y seguro:** 10 caracteres elegidos con `randomInt` de `node:crypto`, sin `0`,
  `O`, `1`, `I` ni `L`, que se confunden al copiarlos.
- **Unicidad:** la clave primaria impide que haya dos códigos iguales. Si un código ya existe, se
  prueba con otro, hasta cinco veces.
- **Un solo uso:** el dominio rechaza usar un código ya usado. El registro del usuario, que lo
  consume y guarda el cambio de estado, se hará en la SCRUM-96.
- `gestorId` todavía no es clave foránea; se añadirá con las migraciones.

# Modelo de datos de las bicicletas (SCRUM-25)

Las bicicletas se guardan en **MongoDB**, en la colección `bicicletas` de la base `MONGO_DB`. Cada
bicicleta es un documento que lleva dentro su histórico.

```json
{
  "_id": "6f1c2a9e-0d5b-4c7e-9a52-3f0c1b8d7e44",
  "gestorId": "2b9d9c1e-5a0f-4b7c-8f3e-91d6a7c4e210",
  "codigo": "BICI-001",
  "modelo": "Urbana 7V",
  "fechaAlta": "2026-12-01",
  "estado": "DISPONIBLE",
  "historial": [{ "tipo": "ALTA", "estado": "DISPONIBLE", "fecha": "2026-12-15T14:30:00.000Z" }]
}
```

| Campo       | Tipo     | Restricciones                           | Descripción                                           |
| ----------- | -------- | --------------------------------------- | ----------------------------------------------------- |
| `_id`       | `string` | Clave primaria (UUID)                   | Identificador interno                                 |
| `gestorId`  | `string` | Obligatorio                             | Gestor propietario                                    |
| `codigo`    | `string` | Obligatorio, único por gestor, hasta 30 | Código identificativo, en mayúsculas                  |
| `modelo`    | `string` | Obligatorio, hasta 100                  | Modelo de la bicicleta                                |
| `fechaAlta` | `string` | Obligatorio, `AAAA-MM-DD`, no futura    | Día en que se incorpora a la flota                    |
| `estado`    | `string` | Obligatorio                             | Estado actual (`DISPONIBLE` al darla de alta)         |
| `historial` | `array`  | Obligatorio, solo se añaden eventos     | Eventos de la bicicleta, del más antiguo al más nuevo |

**Índice:** único sobre `{ gestorId: 1, codigo: 1 }`. Lo garantiza la base de datos, también si
llegan dos altas a la vez.

## Decisiones

- **Por qué MongoDB:** el histórico crece con cada evento (alta, asignación a una estación, baja...).
  Dentro del propio documento se lee con una sola consulta, sin uniones. Los gestores y el plan, que
  son datos relacionales con restricciones, siguen en PostgreSQL.
- **Código único por gestor,** no global: dos organismos pueden usar la misma numeración. Se guarda en
  mayúsculas, así que `bici-1` y `BICI-1` son el mismo código.
- **Aislamiento entre gestores:** el `gestorId` sale siempre de la sesión y todas las consultas
  filtran por él.
- **Histórico de solo añadir:** el alta crea el primer evento; los cambios de estado de otras
  historias (SCRUM-26, baja...) añadirán los suyos.
- **Fecha como texto `AAAA-MM-DD`:** es un día, no un instante, y así no depende de la zona horaria.
  Los eventos del histórico sí llevan la fecha y hora exactas.
- **Pendiente:** el servicio se conecta con el usuario administrador de MongoDB; antes de producción
  hay que crear un usuario de aplicación con permisos solo sobre su base de datos.
- El límite de 100 bicicletas por plan (`maxBicicletas`) se aplicará en la SCRUM-27.

# Modelo de datos de las bicicletas (SCRUM-25 y SCRUM-26)

Las bicicletas se guardan en **MongoDB**, en la colección `bicicletas` de la base `MONGO_DB`. Cada bicicleta es un documento que lleva dentro su histórico y su ubicación actual.

## Colección bicicletas

Ejemplo de una bicicleta asignada a una estación:

```json
{
  "_id": "6f1c2a9e-0d5b-4c7e-9a52-3f0c1b8d7e44",
  "gestorId": "2b9d9c1e-5a0f-4b7c-8f3e-91d6a7c4e210",
  "codigo": "BICI-001",
  "modelo": "Urbana 7V",
  "fechaAlta": "2026-12-01",
  "estado": "DISPONIBLE",
  "ubicacionActual": {
    "estacionId": "a1b2c3d4-1234-4567-8910-123456789abc",
    "anclaje": 1
  },
  "historial": [
    {
      "tipo": "ALTA",
      "estado": "DISPONIBLE",
      "fecha": "2026-12-15T14:30:00.000Z"
    },
    {
      "tipo": "ASIGNACION_ESTACION",
      "estado": "DISPONIBLE",
      "fecha": "2026-12-16T10:00:00.000Z",
      "ubicacion": {
        "estacionId": "a1b2c3d4-1234-4567-8910-123456789abc",
        "anclaje": 1
      }
    }
  ]
}
```

| Campo             | Tipo              | Restricciones                           | Descripción                                           |
| ----------------- | ----------------- | --------------------------------------- | ----------------------------------------------------- |
| `_id`             | `string`          | Clave primaria (UUID)                   | Identificador interno                                 |
| `gestorId`        | `string`          | Obligatorio                             | Gestor propietario                                    |
| `codigo`          | `string`          | Obligatorio, único por gestor, hasta 30 | Código identificativo, en mayúsculas                  |
| `modelo`          | `string`          | Obligatorio, hasta 100                  | Modelo de la bicicleta                                |
| `fechaAlta`       | `string`          | Obligatorio, `AAAA-MM-DD`, no futura    | Día en que se incorpora a la flota                    |
| `estado`          | `string`          | Obligatorio                             | Estado actual (`DISPONIBLE` al darla de alta)         |
| `ubicacionActual` | `object` o `null` | Nulo hasta la primera asignación        | Estación y anclaje actuales                           |
| `historial`       | `array`           | Obligatorio, solo se añaden eventos     | Eventos de la bicicleta, del más antiguo al más nuevo |

### Índices

Se utilizan los siguientes índices:

- Índice único compuesto sobre `{ gestorId: 1, codigo: 1 }`.
- Índice único compuesto parcial sobre `{ gestorId: 1, 'ubicacionActual.estacionId': 1, 'ubicacionActual.anclaje': 1 }`.

El segundo índice impide que dos bicicletas ocupen simultáneamente el mismo anclaje de una estación.
Es parcial porque las bicicletas que todavía no tienen ubicación asignada no deben participar en esta restricción.

La actualización de la ubicación actual y la incorporación del evento al histórico se realizan mediante una única operación sobre el documento de MongoDB.

### Histórico de eventos

Actualmente se contemplan dos tipos de eventos:

- `ALTA`: registra la incorporación de una bicicleta a la flota.
- `ASIGNACION_ESTACION`: registra la asignación de una bicicleta a una estación y anclaje.

Los eventos comparten los atributos `tipo`, `estado` y `fecha`. Los eventos de asignación incluyen, además, la ubicación.

Las fechas de los eventos se almacenan como fechas en MongoDB y se representan en formato ISO 8601 en los ejemplos JSON.

## Colección estaciones_proyeccion

El microservicio de bicicletas mantiene una proyección de las estaciones registradas por gestores.
Esta colección se actualiza mediante el evento `estacion.registrada` publicado en RabbitMQ.

```json
{
  "_id": "a1b2c3d4-1234-4567-8910-123456789abc",
  "gestorId": "2b9d9c1e-5a0f-4b7c-8f3e-91d6a7c4e210",
  "capacidad": 10
}
```

| Campo       | Tipo     | Descripción                              |
| ----------- | -------- | ---------------------------------------- |
| `_id`       | `string` | Identificador de la estación (UUID)      |
| `gestorId`  | `string` | Gestor propietario de la estación        |
| `capacidad` | `number` | Número máximo de anclajes de la estación |

Esta proyección contiene únicamente los datos necesarios para comprobar si una bicicleta puede asignarse a una estación.

El microservicio de gestores mantiene los datos originales de las estaciones en PostgreSQL.

## Decisiones

- **Por qué MongoDB:** el histórico crece con cada evento (alta, asignación a una estación, baja...).
  Dentro del propio documento se lee con una sola consulta, sin uniones. Los gestores y el plan, que
  son datos relacionales con restricciones, siguen en PostgreSQL.
- **Código único por gestor,** no global: dos organismos pueden usar la misma numeración. Se guarda en
  mayúsculas, así que `bici-1` y `BICI-1` son el mismo código.
- **Aislamiento entre gestores:** el `gestorId` sale siempre de la sesión y las consultas asociadas
  a las peticiones del gestor filtran por él.
- **Histórico de solo añadir:** el alta crea el primer evento y cada nueva asignación a una estación
  incorpora un evento al histórico.
- **Fecha como texto `AAAA-MM-DD`:** es un día, no un instante, y así no depende de la zona horaria.
  Los eventos del histórico sí llevan la fecha y hora exactas.
- **Pendiente:** el servicio se conecta con el usuario administrador de MongoDB; antes de producción
  hay que crear un usuario de aplicación con permisos solo sobre su base de datos.
- El límite de 100 bicicletas por plan (`maxBicicletas`) se aplicará en la SCRUM-27.
- **Ubicación actual:** se almacena junto al histórico para consultar la ubicación de una bicicleta
  sin necesidad de recorrer todos sus eventos.
- **Asignación de anclajes:** se selecciona el primer anclaje libre y se garantiza su exclusividad
  mediante un índice único parcial.

# Modelo de datos de las estaciones (SCRUM-64)

Las estaciones se guardan en PostgreSQL, en la tabla `estaciones`.

| Columna     | Tipo               | Restricciones                 | Descripción                       |
| ----------- | ------------------ | ----------------------------- | --------------------------------- |
| `id`        | `uuid`             | Clave primaria                | Identificador de la estación      |
| `gestorId`  | `uuid`             | Obligatorio, indexado         | Gestor propietario                |
| `nombre`    | `varchar(100)`     | Obligatorio, único por gestor | Nombre de la estación             |
| `direccion` | `varchar(200)`     | Obligatorio                   | Dirección postal                  |
| `latitud`   | `double precision` | Obligatorio, entre -90 y 90   | Coordenada                        |
| `longitud`  | `double precision` | Obligatorio, entre -180 y 180 | Coordenada                        |
| `capacidad` | `int`              | Obligatorio, mayor que 0      | Número de anclajes de la estación |

```mermaid
erDiagram
  GESTOR ||--o{ ESTACION : "gestiona"
  ESTACION {
    uuid id PK
    uuid gestorId
    varchar nombre
    varchar direccion
    double latitud
    double longitud
    int capacidad
  }
```

## Tabla ocupaciones_estacion

El microservicio de gestores mantiene en PostgreSQL una proyección de las asignaciones actuales de bicicletas.

Esta tabla se actualiza mediante el evento `bicicleta.asignada` publicado en RabbitMQ.

| Campo         | Tipo          | Restricciones  | Descripción                          |
| ------------- | ------------- | -------------- | ------------------------------------ |
| `bicicletaId` | `uuid`        | Clave primaria | Identificador de la bicicleta        |
| `gestorId`    | `uuid`        | Obligatorio    | Gestor propietario                   |
| `estacionId`  | `uuid`        | Obligatorio    | Estación en la que está la bicicleta |
| `anclaje`     | `integer`     | Obligatorio    | Número del anclaje ocupado           |
| `fecha`       | `timestamptz` | Obligatorio    | Fecha y hora de la asignación        |

Se utiliza un índice compuesto sobre `gestorId` y `estacionId` para facilitar las consultas de ocupación de las estaciones.

La clave primaria es `bicicletaId`, por lo que existe un único registro de ocupación por bicicleta.
Las actualizaciones se realizan mediante `upsert`, evitando duplicados al volver a procesar una misma asignación.

Los anclajes libres se calculan restando los anclajes ocupados a la capacidad de la estación.

## Decisiones

- **Aislamiento entre gestores:** el `gestorId` sale siempre de la sesión, nunca de la petición, y
  todas las consultas filtran por él.
- **Capacidad:** no puede superar `maxAnclajesPorEstacion` del plan. Lo comprueba el dominio; la
  base de datos solo exige que sea positiva, porque el límite puede cambiar con el plan.
- **Nombre único por gestor,** no global: dos gestores pueden tener una "Plaza Mayor".
- **Coordenadas** como `double precision`: de sobra para la precisión de un mapa.
- `gestorId` todavía no es clave foránea; se añadirá con las migraciones.
- El límite de estaciones por plan (`maxEstaciones`) se aplicará en la SCRUM-66.

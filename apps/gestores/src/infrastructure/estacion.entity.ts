import { Check, Column, Entity, Index, PrimaryColumn, Unique } from 'typeorm';

@Entity('estaciones')
// El nombre solo debe ser único dentro de cada gestor.
@Unique(['gestorId', 'nombre'])
// La base de datos también rechaza coordenadas y capacidades no válidas.
@Check('"latitud" BETWEEN -90 AND 90 AND "longitud" BETWEEN -180 AND 180 AND "capacidad" > 0')
export class EstacionEntity {
  @PrimaryColumn('uuid')
  id!: string;

  @Index()
  @Column('uuid')
  gestorId!: string;

  @Column('varchar', { length: 100 })
  nombre!: string;

  @Column('varchar', { length: 200 })
  direccion!: string;

  @Column('double precision')
  latitud!: number;

  @Column('double precision')
  longitud!: number;

  @Column('int')
  capacidad!: number;
}

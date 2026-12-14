import { Check, Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('planes')
// La base de datos también rechaza límites no válidos, aunque no lleguen por la API.
@Check('"maxEstaciones" > 0 AND "maxBicicletas" > 0 AND "maxAnclajesPorEstacion" > 0')
export class PlanEntity {
  @PrimaryColumn('varchar')
  id!: 'BASICO';

  @Column('int')
  maxEstaciones!: number;

  @Column('int')
  maxBicicletas!: number;

  @Column('int')
  maxAnclajesPorEstacion!: number;
}

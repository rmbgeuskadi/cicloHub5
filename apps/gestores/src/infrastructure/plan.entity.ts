import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('planes')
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

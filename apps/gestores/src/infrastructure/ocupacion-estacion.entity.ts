import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

@Entity('ocupaciones_estacion')
@Index(['gestorId', 'estacionId'])
export class OcupacionEstacionEntity {
  @PrimaryColumn('uuid')
  bicicletaId!: string;

  @Column('uuid')
  gestorId!: string;

  @Column('uuid')
  estacionId!: string;

  @Column('int')
  anclaje!: number;

  @Column('timestamptz')
  fecha!: Date;
}

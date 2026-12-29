import { Column, Entity, PrimaryColumn, Unique } from 'typeorm';

@Entity('gestores')
@Unique(['nif'])
@Unique(['email'])
export class GestorEntity {
  @PrimaryColumn('uuid')
  id!: string;

  @Column('varchar')
  nombre!: string;

  @Column('varchar')
  nif!: string;

  @Column('varchar')
  email!: string;

  @Column('varchar')
  plan!: 'BASICO';

  @Column('varchar', { nullable: true })
  passwordHash!: string | null;

  @Column('varchar', { nullable: true })
  invitacionHash!: string | null;

  @Column('timestamptz', { nullable: true })
  invitacionCaduca!: Date | null;
}

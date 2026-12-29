import { Column, Entity, Index, PrimaryColumn, Unique } from 'typeorm';

@Entity('usuarios')
@Unique('uq_usuarios_email', ['email'])
export class UsuarioEntity {
  @PrimaryColumn('uuid')
  id!: string;

  @Index()
  @Column('uuid')
  gestorId!: string;

  @Column('text')
  nombre!: string;

  @Column('text')
  apellidos!: string;

  @Column('text')
  email!: string;

  @Column('varchar', { length: 9 })
  telefono!: string;

  @Column('date')
  fechaNacimiento!: string;

  @Column('text')
  passwordHash!: string;

  @Column('boolean')
  consentimiento!: boolean;
}

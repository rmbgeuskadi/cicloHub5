import { Check, Column, Entity, Index, PrimaryColumn } from 'typeorm';

@Entity('codigos_activacion')
// La base de datos también rechaza cualquier otro estado.
@Check(`"estado" IN ('ACTIVO', 'USADO')`)
export class CodigoActivacionEntity {
  // Al ser la clave primaria, no puede haber dos códigos iguales.
  @PrimaryColumn('varchar', { length: 10 })
  codigo!: string;

  @Index()
  @Column('uuid')
  gestorId!: string;

  @Column('varchar')
  estado!: 'ACTIVO' | 'USADO';

  @Column('timestamptz')
  creadoEn!: Date;
}

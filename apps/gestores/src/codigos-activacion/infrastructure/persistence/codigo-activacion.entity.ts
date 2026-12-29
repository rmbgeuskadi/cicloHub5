import { Check, Column, Entity, Index, PrimaryColumn } from 'typeorm';
import { EstadoCodigo } from '../../domain/entities/codigo-activacion';

@Entity('codigos_activacion')
// La base de datos también rechaza cualquier otro estado.
@Check(`"estado" IN ('ACTIVO', 'RESERVADO', 'USADO')`)
export class CodigoActivacionEntity {
  // Al ser la clave primaria, no puede haber dos códigos iguales.
  @PrimaryColumn('varchar', { length: 10 })
  codigo!: string;

  @Index()
  @Column('uuid')
  gestorId!: string;

  @Column('varchar')
  estado!: EstadoCodigo;

  @Column('timestamptz')
  creadoEn!: Date;

  @Column('uuid', { nullable: true, select: false })
  usuarioId!: string | null;
}

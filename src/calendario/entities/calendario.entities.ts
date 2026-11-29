import { Column, CreateDateColumn, DeleteDateColumn, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { Horario } from '../../horarios/entities/horario.entity';
import { Sucursale } from '../../sucursales/entities/sucursales.entity';

/** Historial de horarios de un empleado: cada fila vale de `desde` a `hasta` (null = vigente). */
@Entity('empleado_horarios')
export class EmpleadoHorario {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id!: string;

  @Column({ type: 'varchar', length: 36 })
  empleado_id!: string;

  @Column({ type: 'varchar', length: 36 })
  horario_id!: string;

  @Column({ type: 'date' })
  desde!: string;

  @Column({ type: 'date', nullable: true })
  hasta!: string | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  creado_por!: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at!: Date;

  /** Registro inactivado (nunca se borra); las consultas lo ignoran. */
  @DeleteDateColumn({ name: 'inactivado_at', type: 'timestamp', nullable: true })
  inactivado_at!: Date | null;

  @ManyToOne(() => Horario, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'horario_id' })
  horario!: Horario;
}

export enum TipoInhabil {
  FESTIVO = 'FESTIVO',
  CIERRE = 'CIERRE',
}

/** Festivo o cierre de la empresa (sucursal_id null) o de una sucursal. */
@Entity('dias_inhabiles')
export class DiaInhabil {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id!: string;

  @Column({ type: 'varchar', length: 36 })
  tenant_id!: string;

  @Column({ type: 'varchar', length: 36, nullable: true })
  sucursal_id!: string | null;

  @Column({ type: 'date' })
  fecha!: string;

  @Column({ type: 'varchar', length: 120 })
  nombre!: string;

  @Column({ type: 'enum', enum: TipoInhabil, default: TipoInhabil.FESTIVO })
  tipo!: TipoInhabil;

  @Column({ type: 'boolean', default: true })
  se_paga!: boolean;

  @Column({ type: 'varchar', length: 36, nullable: true })
  creado_por!: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at!: Date;

  /** Registro inactivado (nunca se borra); las consultas lo ignoran. */
  @DeleteDateColumn({ name: 'inactivado_at', type: 'timestamp', nullable: true })
  inactivado_at!: Date | null;

  @ManyToOne(() => Sucursale, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'sucursal_id' })
  sucursal!: Sucursale | null;
}

export enum TipoExcepcion {
  /** Día laboral que se le da libre (con o sin goce). */
  DESCANSO = 'DESCANSO',
  /** Día no laboral que trabaja para reponer una falta. */
  REPOSICION = 'REPOSICION',
  /** Ese día usa otro horario. */
  TURNO_ESPECIAL = 'TURNO_ESPECIAL',
  /** Trabaja un día de descanso o festivo (se paga aparte). */
  DIA_EXTRA = 'DIA_EXTRA',
}

/** Ajuste del calendario de un empleado para una fecha concreta. */
@Entity('excepciones_calendario')
export class ExcepcionCalendario {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id!: string;

  @Column({ type: 'varchar', length: 36 })
  tenant_id!: string;

  @Column({ type: 'varchar', length: 36 })
  empleado_id!: string;

  @Column({ type: 'date' })
  fecha!: string;

  @Column({ type: 'enum', enum: TipoExcepcion })
  tipo!: TipoExcepcion;

  @Column({ type: 'boolean', nullable: true })
  con_goce!: boolean | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  horario_id!: string | null;

  @Column({ type: 'date', nullable: true })
  repone_fecha!: string | null;

  @Column({ type: 'text' })
  motivo!: string;

  @Column({ type: 'varchar', length: 36 })
  creado_por!: string;

  @Column({ type: 'varchar', length: 150, nullable: true })
  creado_por_nombre!: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at!: Date;

  /** Registro inactivado (nunca se borra); las consultas lo ignoran. */
  @DeleteDateColumn({ name: 'inactivado_at', type: 'timestamp', nullable: true })
  inactivado_at!: Date | null;

  @ManyToOne(() => Horario, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'horario_id' })
  horario!: Horario | null;
}

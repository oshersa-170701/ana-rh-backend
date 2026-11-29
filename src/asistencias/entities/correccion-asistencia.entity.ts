import { Column, CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';
import { TipoEvento } from './asistencia.entity';

export enum AccionCorreccion {
  CREAR = 'CREAR',
  EDITAR = 'EDITAR',
  ELIMINAR = 'ELIMINAR',
}

/**
 * Bitácora inmutable de correcciones manuales de asistencia.
 * No tiene FK a asistencias para conservar el rastro de checadas eliminadas.
 */
@Entity('asistencias_correcciones')
export class CorreccionAsistencia {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id!: string;

  @Column({ type: 'varchar', length: 36 })
  tenant_id!: string;

  @Column({ type: 'varchar', length: 36 })
  empleado_id!: string;

  @Column({ type: 'varchar', length: 36 })
  asistencia_id!: string;

  @Column({ type: 'date' })
  fecha!: string;

  @Column({ type: 'enum', enum: TipoEvento })
  tipo_evento!: TipoEvento;

  @Column({ type: 'enum', enum: AccionCorreccion })
  accion!: AccionCorreccion;

  @Column({ type: 'time', nullable: true })
  hora_anterior!: string | null;

  @Column({ type: 'time', nullable: true })
  hora_nueva!: string | null;

  @Column({ type: 'text' })
  motivo!: string;

  @Column({ type: 'varchar', length: 36 })
  realizado_por!: string;

  @Column({ type: 'varchar', length: 20 })
  realizado_por_rol!: string;

  @Column({ type: 'varchar', length: 150, nullable: true })
  realizado_por_nombre!: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at!: Date;
}

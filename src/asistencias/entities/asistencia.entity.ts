import {
  Entity,
  Column,
  PrimaryColumn,
  CreateDateColumn,
  DeleteDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Empresa } from '../../empresas/entities/empresa.entity';
// Asegúrate de tener al menos export class Empleado {} en su archivo para que no marque error
import { Empleado } from '../../empleados/entities/empleado.entity';

export enum TipoEvento {
  ENTRADA = 'ENTRADA',
  INICIO_ALMUERZO = 'INICIO_ALMUERZO',
  FIN_ALMUERZO = 'FIN_ALMUERZO',
  SALIDA = 'SALIDA',
}

export enum MetodoValidacion {
  FACIAL = 'FACIAL',
  MANUAL = 'MANUAL',
}

@Entity('asistencias')
export class Asistencia {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id!: string;

  @Column({ type: 'varchar', length: 36 })
  tenant_id!: string;

  @Column({ type: 'varchar', length: 36 })
  empleado_id!: string;

  @Column({ type: 'date' })
  fecha!: string;

  @Column({ type: 'enum', enum: TipoEvento })
  tipo_evento!: TipoEvento;

  @Column({ type: 'time' })
  hora!: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  foto_evidencia_url!: string;

  @Column({
    type: 'enum',
    enum: MetodoValidacion,
    default: MetodoValidacion.FACIAL,
  })
  metodo_validacion!: MetodoValidacion;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  score_confianza_ia!: number;

  /** Kiosco que registró la checada (null = captura manual o anterior a los kioscos). */
  @Column({ type: 'varchar', length: 36, nullable: true })
  kiosco_id!: string | null;

  /** Id que generó la tableta: evita duplicados al reenviar checadas. */
  @Column({ type: 'varchar', length: 36, nullable: true, unique: true })
  id_cliente!: string | null;

  /** Capturada sin internet (fecha/hora de la tableta) y sincronizada después. */
  @Column({ type: 'boolean', default: false })
  capturada_sin_conexion!: boolean;

  @Column({ type: 'timestamp', nullable: true })
  sincronizada_at!: Date | null;

  /** Quién capturó o corrigió la checada manualmente (null = kiosco). */
  @Column({ type: 'varchar', length: 36, nullable: true })
  registrado_por!: string | null;

  /** Motivo de la última corrección manual; el historial completo está en asistencias_correcciones. */
  @Column({ type: 'text', nullable: true })
  motivo_correccion!: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at!: Date;

  /** Registro inactivado (nunca se borra); las consultas lo ignoran. */
  @DeleteDateColumn({ name: 'inactivado_at', type: 'timestamp', nullable: true })
  inactivado_at!: Date | null;

  // --- Relaciones ---
  @ManyToOne(() => Empresa)
  @JoinColumn({ name: 'tenant_id' })
  empresa!: Empresa;

  @ManyToOne(() => Empleado)
  @JoinColumn({ name: 'empleado_id' })
  empleado!: Empleado;
}

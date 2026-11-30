import {
  Entity,
  Column,
  PrimaryColumn,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';

import { Empleado } from '../../empleados/entities/empleado.entity';
import { Nomina } from 'src/nominas/entities/nomina.entity';

@Entity('nominas_detalles')
export class NominaDetalle {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id!: string;

  @Column({ type: 'varchar', length: 36 })
  nomina_id!: string;

  @Column({ type: 'varchar', length: 36 })
  empleado_id!: string;

  @Column({ type: 'int', default: 0 })
  dias_asistidos!: number;

  /** Días sin checadas cubiertos por incidencia de vacaciones (se pagan). */
  @Column({ type: 'int', default: 0 })
  dias_vacaciones!: number;

  /** Días sin checadas cubiertos por permiso (no se pagan). */
  @Column({ type: 'int', default: 0 })
  dias_permiso!: number;

  /** Festivos/cierres pagados y descansos con goce (se pagan sin trabajar). */
  @Column({ type: 'int', default: 0 })
  dias_pagados_sin_trabajar!: number;

  @Column({ type: 'int', default: 0 })
  faltas!: number;

  /** Faltas compensadas con un día de reposición trabajado. */
  @Column({ type: 'int', default: 0 })
  faltas_repuestas!: number;

  /** Días de descanso trabajados (se pagan al doble). */
  @Column({ type: 'int', default: 0 })
  dias_extra!: number;

  /** Festivos trabajados (se pagan al triple). */
  @Column({ type: 'int', default: 0 })
  festivos_trabajados!: number;

  /** Días con entrada pero sin salida: no se pagan hasta corregirlos. */
  @Column({ type: 'int', default: 0 })
  dias_sin_salida!: number;

  /** Informativos: no generan descuento. */
  @Column({ type: 'int', default: 0 })
  retardos!: number;

  @Column({ type: 'int', default: 0 })
  minutos_retardo!: number;

  @Column({ type: 'decimal', precision: 5, scale: 2, default: 0 })
  horas_extra!: number;

  /** Primeras 9 horas extra de cada semana (al doble). */
  @Column({ type: 'decimal', precision: 6, scale: 2, default: 0 })
  horas_extra_dobles!: number;

  /** Horas extra que pasan de 9 en la semana (al triple). */
  @Column({ type: 'decimal', precision: 6, scale: 2, default: 0 })
  horas_extra_triples!: number;

  /** Detectadas y no aprobadas todavía (no se pagan). */
  @Column({ type: 'decimal', precision: 6, scale: 2, default: 0 })
  horas_extra_por_aprobar!: number;

  /** Salidas antes de la hora (informativo). */
  @Column({ type: 'int', default: 0 })
  salidas_anticipadas!: number;

  @Column({ type: 'int', default: 0 })
  minutos_salida_anticipada!: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  pago_base!: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  pago_horas_extra!: number;

  /** Pago de días extra (2×) y festivos trabajados (3×). */
  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  pago_dias_especiales!: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  total_neto!: number;

  @CreateDateColumn({ type: 'timestamp' })
  created_at!: Date;

  // --- Relaciones ---
  @ManyToOne(() => Nomina, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'nomina_id' })
  nomina!: Nomina;

  @ManyToOne(() => Empleado)
  @JoinColumn({ name: 'empleado_id' })
  empleado!: Empleado;
}
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm';
import { Empresa } from '../../empresas/entities/empresa.entity';
import { Sucursale } from '../../sucursales/entities/sucursales.entity';

/** Plantilla de horario de una sucursal. Se asigna a empleados vía empleados.horario_id. */
@Entity('horarios')
export class Horario {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id!: string;

  @Column({ type: 'varchar', length: 36 })
  tenant_id!: string;

  @Column({ type: 'varchar', length: 36 })
  sucursal_id!: string;

  @Column({ type: 'varchar', length: 100 })
  nombre!: string;

  /** 'HH:MM:SS' */
  @Column({ type: 'time' })
  hora_entrada!: string;

  @Column({ type: 'time' })
  hora_salida!: string;

  @Column({ type: 'time', nullable: true })
  hora_inicio_comida!: string | null;

  @Column({ type: 'time', nullable: true })
  hora_fin_comida!: string | null;

  /** Días ISO: 1 = lunes … 7 = domingo. */
  @Column({
    type: 'varchar',
    length: 20,
    transformer: {
      to: (dias: number[] | undefined) => (dias ? [...dias].sort().join(',') : dias),
      from: (valor: string | null) =>
        valor ? valor.split(',').map(Number).filter((n) => n >= 1 && n <= 7) : [],
    },
  })
  dias_laborales!: number[];

  @Column({ type: 'smallint', default: 10 })
  tolerancia_min!: number;

  @Column({ type: 'smallint', default: 30 })
  anticipacion_min!: number;

  /** Minutos después de la hora de salida a partir de los cuales se detecta tiempo extra. */
  @Column({ type: 'smallint', default: 30 })
  minutos_minimos_extra!: number;

  /** Inactivo: no se ofrece para nuevas asignaciones; se puede reactivar. */
  @Column({ type: 'boolean', default: true })
  activo!: boolean;

  @CreateDateColumn({ type: 'timestamp' })
  created_at!: Date;

  @ManyToOne(() => Empresa, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'tenant_id' })
  empresa!: Empresa;

  @ManyToOne(() => Sucursale, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'sucursal_id' })
  sucursal!: Sucursale;
}

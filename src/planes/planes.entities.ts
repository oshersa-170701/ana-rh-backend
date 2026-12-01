import { Column, CreateDateColumn, DeleteDateColumn, Entity, PrimaryColumn } from 'typeorm';

/** Plan comercial que crea el superadmin (nombre, precios, tope y permisos). */
@Entity('planes')
export class Plan {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id!: string;

  @Column({ type: 'varchar', length: 100 })
  nombre!: string;

  @Column({ type: 'text', nullable: true })
  descripcion!: string | null;

  /** Pago único por sucursal (configuración e implementación). */
  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  precio_configuracion!: number;

  /** Suscripción mensual por sucursal. */
  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  precio_mensual!: number;

  /** Tope de colaboradores activos por sucursal. */
  @Column({ type: 'int', default: 25 })
  limite_empleados!: number;

  /** Módulos visibles y funciones incluidas (ver PERMISOS). */
  @Column({ type: 'json' })
  funciones!: Record<string, boolean>;

  /** Inactivo: no se puede asignar a sucursales nuevas (las asignadas siguen). */
  @Column({ type: 'boolean', default: true })
  activo!: boolean;

  @CreateDateColumn({ type: 'timestamp' })
  created_at!: Date;
}

/** Plan asignado a una sucursal con su vigencia (las anteriores quedan inactivadas). */
@Entity('sucursal_planes')
export class SucursalPlan {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id!: string;

  @Column({ type: 'varchar', length: 36 })
  sucursal_id!: string;

  @Column({ type: 'varchar', length: 36 })
  plan_id!: string;

  @Column({ type: 'date' })
  vigente_desde!: string;

  /** null = sin vencimiento. */
  @Column({ type: 'date', nullable: true })
  vigente_hasta!: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  notas!: string | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  creado_por!: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at!: Date;

  @DeleteDateColumn({ name: 'inactivado_at', type: 'timestamp', nullable: true })
  inactivado_at!: Date | null;
}

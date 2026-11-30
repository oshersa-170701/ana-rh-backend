import { Column, CreateDateColumn, DeleteDateColumn, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { Empresa } from '../../empresas/entities/empresa.entity';
import { Sucursale } from '../../sucursales/entities/sucursales.entity';

/**
 * Empresa o sucursal que supervisa un empleado con acceso. sucursal_id null
 * = todas las sucursales de la empresa. Al cambiar el alcance, las filas
 * anteriores se inactivan (nunca se borran).
 */
@Entity('supervisor_alcances')
export class SupervisorAlcance {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id!: string;

  @Column({ type: 'varchar', length: 36 })
  empleado_id!: string;

  @Column({ type: 'varchar', length: 36 })
  tenant_id!: string;

  @Column({ type: 'varchar', length: 36, nullable: true })
  sucursal_id!: string | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  creado_por!: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at!: Date;

  @DeleteDateColumn({ name: 'inactivado_at', type: 'timestamp', nullable: true })
  inactivado_at!: Date | null;

  @ManyToOne(() => Empresa)
  @JoinColumn({ name: 'tenant_id' })
  empresa!: Empresa;

  @ManyToOne(() => Sucursale)
  @JoinColumn({ name: 'sucursal_id' })
  sucursal!: Sucursale | null;
}

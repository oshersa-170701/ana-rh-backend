import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { Sucursale } from '../../sucursales/entities/sucursales.entity';
import { Empresa } from '../../empresas/entities/empresa.entity';

/** Tableta de checado registrada en una sucursal. */
@Entity('kioscos')
export class Kiosco {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id!: string;

  @Column({ type: 'varchar', length: 36 })
  tenant_id!: string;

  @Column({ type: 'varchar', length: 36 })
  sucursal_id!: string;

  @Column({ type: 'varchar', length: 100 })
  nombre!: string;

  /** SHA-256 del código de activación (nunca se devuelve). */
  @Column({ type: 'char', length: 64, select: false })
  token_hash!: string;

  /** Últimos 4 caracteres del código, para reconocerlo en pantalla. */
  @Column({ type: 'varchar', length: 4 })
  token_pista!: string;

  @Column({ type: 'varchar', length: 36 })
  creado_por!: string;

  /** false = suspendido por el superadmin (el código sigue siendo el mismo). */
  @Column({ type: 'boolean', default: true })
  activo!: boolean;

  @Column({ type: 'timestamp', nullable: true })
  ultimo_uso!: Date | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at!: Date;

  @ManyToOne(() => Sucursale, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'sucursal_id' })
  sucursal!: Sucursale;

  @ManyToOne(() => Empresa, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'tenant_id' })
  empresa!: Empresa;
}

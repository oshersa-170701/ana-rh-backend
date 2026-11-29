import {
  Entity,
  Column,
  PrimaryColumn,
  CreateDateColumn,
  ManyToMany,
  JoinTable,
} from 'typeorm';
import { Empresa } from '../../empresas/entities/empresa.entity';

export type RolUsuario = 'superadmin' | 'admin_empresa';

/** Cuentas que no son empleados: superadmin y administradores de empresas. */
@Entity('usuarios')
export class Usuario {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id!: string;

  @Column({ type: 'varchar', length: 100, unique: true, name: 'user' })
  user!: string;

  @Column({ type: 'varchar', length: 255, select: false })
  password_hash!: string;

  @Column({ type: 'varchar', length: 20, default: 'superadmin' })
  rol!: RolUsuario;

  @Column({ type: 'varchar', length: 150, nullable: true })
  nombre!: string | null;

  @Column({ type: 'boolean', default: true })
  activo!: boolean;

  /** Empresas que administra (solo admin_empresa). */
  @ManyToMany(() => Empresa)
  @JoinTable({
    name: 'usuarios_empresas',
    joinColumn: { name: 'usuario_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'tenant_id', referencedColumnName: 'id' },
  })
  empresas!: Empresa[];

  @CreateDateColumn({ type: 'timestamp' })
  created_at!: Date;
}

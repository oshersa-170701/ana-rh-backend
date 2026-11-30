import { Column, CreateDateColumn, DeleteDateColumn, Entity, PrimaryColumn } from 'typeorm';

/** Administrador a cargo de un supervisor (un supervisor puede tener varios). Nunca se borra: se inactiva. */
@Entity('supervisor_jefes')
export class SupervisorJefe {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id!: string;

  @Column({ type: 'varchar', length: 36 })
  supervisor_id!: string;

  @Column({ type: 'varchar', length: 36 })
  admin_id!: string;

  @Column({ type: 'varchar', length: 36, nullable: true })
  creado_por!: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at!: Date;

  @DeleteDateColumn({ name: 'inactivado_at', type: 'timestamp', nullable: true })
  inactivado_at!: Date | null;
}

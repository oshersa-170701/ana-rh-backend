import {
  Entity,
  Column,
  PrimaryColumn,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Empresa } from '../../empresas/entities/empresa.entity';
import { Sucursale } from 'src/sucursales/entities/sucursales.entity';
import { Horario } from '../../horarios/entities/horario.entity';
// Asegúrate de tener export class Sucursal {} en su archivo
@Entity('empleados')
export class Empleado {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id!: string;

  // Hacemos estos campos opcionales y sin restricciones de relación
  @Column({ type: 'varchar', length: 36, nullable: true })
  tenant_id!: string | null;

  @Column({ type: 'varchar', length: 36, nullable: true })
  sucursal_id!: string | null;

  @Column({ type: 'varchar', length: 150 })
  nombre_completo!: string;

  @Column({ type: 'varchar', length: 18, unique: true })
  curp!: string;

  @Column({ type: 'varchar', length: 11, nullable: true })
  nss!: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  salario_diario!: number;

  @Column({ type: 'varchar', length: 100, nullable: true })
  puesto!: string;

  // --- Datos Biométricos e IA ---
  @Column({ type: 'varchar', length: 255, nullable: true })
  foto_perfil_url!: string;

  // select:false → nunca sale en consultas/relaciones salvo que se pida explícitamente
  @Column({ type: 'json', nullable: true, select: false })
  face_embedding!: any;

  @Column({ type: 'boolean', default: true })
  estatus!: boolean;

  // ✨ NUEVA COLUMNA: Identificador único opcional para empleados autorizados
  @Column({ type: 'varchar', length: 100, unique: true, nullable: true })
  user!: string | null;

  // ✨ NUEVA COLUMNA: Hash de contraseña con espacio seguro para bcrypt
  @Column({ type: 'varchar', length: 255, nullable: true, select: false })
  password_hash!: string | null;

  /** Tipo de acceso al panel (null = sin acceso). */
  @Column({ type: 'enum', enum: ['SUPERVISOR', 'ADMINISTRADOR'], nullable: true })
  tipo_acceso!: 'SUPERVISOR' | 'ADMINISTRADOR' | null;

  /** Administrador: plan que le asigna el superadmin (BASICO | INTEGRAL). */
  @Column({ type: 'varchar', length: 12, nullable: true })
  plan!: 'BASICO' | 'INTEGRAL' | null;

  /** Administrador: tope de colaboradores activos por sucursal de sus empresas. */
  @Column({ type: 'int', nullable: true })
  limite_empleados!: number | null;

  /** Columna anterior (informativa): SUCURSAL o EMPRESA. */
  @Column({ type: 'varchar', length: 10, default: 'SUCURSAL' })
  alcance_supervisor!: 'SUCURSAL' | 'EMPRESA';

  /** Acceso de supervisor suspendido sin perder su usuario. */
  @Column({ type: 'boolean', default: true })
  acceso_activo!: boolean;

  @CreateDateColumn({ type: 'timestamp' })
  created_at!: Date;

  // --- Relaciones ---
  @ManyToOne(() => Empresa)
  @JoinColumn({ name: 'tenant_id' })
  empresa!: Empresa;

  @ManyToOne(() => Sucursale)
  @JoinColumn({ name: 'sucursal_id' })
  sucursal!: Sucursale;

  /** Horario asignado (null = sin horario; el kiosco solo valida la secuencia). */
  @Column({ type: 'varchar', length: 36, nullable: true })
  horario_id!: string | null;

  @ManyToOne(() => Horario, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'horario_id' })
  horario!: Horario | null;
}

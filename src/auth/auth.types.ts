/**
 * - superadmin: dueño de la plataforma (todas las empresas, kioscos, cobro).
 * - admin_empresa: administrador de una o varias empresas (tabla usuarios).
 * - admin_sucursal: supervisor (empleado con acceso) de su sucursal o de toda su empresa.
 */
export type Rol = 'superadmin' | 'admin_empresa' | 'admin_sucursal';

/** Alcance del supervisor: solo su sucursal o todas las de su empresa. */
export type AlcanceSupervisor = 'SUCURSAL' | 'EMPRESA';

/**
 * Sesión del usuario. El JWT solo firma `sub` y `rol`; el AuthGuard completa
 * el resto desde la base en cada petición, así un cambio de permisos o una
 * baja aplican de inmediato sin esperar a que caduque el token.
 */
export interface JwtPayload {
  sub: string;
  rol: Rol;
  /** Supervisor: su empresa. */
  tenant_id?: string | null;
  /** Supervisor: su sucursal. */
  sucursal_id?: string | null;
  /** Supervisor: alcance. */
  alcance?: AlcanceSupervisor;
  /** Administrador: empresas que administra. */
  tenants?: string[];
}

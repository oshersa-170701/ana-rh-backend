/**
 * - superadmin: dueño de la plataforma (todas las empresas, kioscos, cobro).
 * - admin_empresa: administrador de una o varias empresas (tabla usuarios).
 * - admin_sucursal: supervisor (empleado con acceso) de una o varias empresas
 *   y/o sucursales.
 */
export type Rol = 'superadmin' | 'admin_empresa' | 'admin_sucursal';

/** Un alcance del supervisor: toda una empresa (sucursal_id null) o una sucursal. */
export interface AlcanceSupervisorItem {
  tenant_id: string;
  sucursal_id: string | null;
}

/**
 * Sesión del usuario. El JWT solo firma `sub` y `rol`; el AuthGuard completa
 * el resto desde la base en cada petición, así un cambio de permisos o una
 * baja aplican de inmediato sin esperar a que caduque el token.
 */
export interface JwtPayload {
  sub: string;
  rol: Rol;
  /** Supervisor: empresa y sucursal donde trabaja (no limitan lo que ve). */
  tenant_id?: string | null;
  sucursal_id?: string | null;
  /** Supervisor: empresas/sucursales que supervisa. */
  alcances?: AlcanceSupervisorItem[];
  /** Administrador: empresas que administra. */
  tenants?: string[];
}

/**
 * - superadmin: dueño de la plataforma (todas las empresas, kioscos, cobro).
 * - admin_empresa: empleado con tipo_acceso ADMINISTRADOR (una o varias empresas completas).
 * - admin_sucursal: empleado con tipo_acceso SUPERVISOR (una o varias empresas
 *   y/o sucursales).
 */
export type Rol = 'superadmin' | 'admin_empresa' | 'admin_sucursal';

/** Tipo de acceso guardado en el empleado. */
export type TipoAcceso = 'SUPERVISOR' | 'ADMINISTRADOR';

/** Rol de sesión que corresponde a cada tipo de acceso. */
export const ROL_POR_TIPO: Record<TipoAcceso, Rol> = {
  SUPERVISOR: 'admin_sucursal',
  ADMINISTRADOR: 'admin_empresa',
};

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

export type Rol = 'superadmin' | 'admin_sucursal';

/** Contenido firmado dentro del JWT. */
export interface JwtPayload {
  sub: string;
  rol: Rol;
  tenant_id?: string | null;
  sucursal_id?: string | null;
}

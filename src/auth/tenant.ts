import { ForbiddenException } from '@nestjs/common';
import { JwtPayload } from './auth.types';

/**
 * El superadmin opera sobre cualquier empresa; un supervisor solo sobre la
 * suya. Lanza 403 si el recurso pertenece a otro tenant.
 */
export function assertTenant(
  user: JwtPayload,
  tenantId: string | null | undefined,
): void {
  if (user.rol === 'superadmin') return;
  if (!user.tenant_id || tenantId !== user.tenant_id) {
    throw new ForbiddenException('El recurso pertenece a otra empresa');
  }
}

/** Igual que assertTenant, y además exige la misma sucursal del supervisor. */
export function assertSucursal(
  user: JwtPayload,
  tenantId: string | null | undefined,
  sucursalId: string | null | undefined,
): void {
  assertTenant(user, tenantId);
  if (user.rol === 'superadmin') return;
  if (!user.sucursal_id || sucursalId !== user.sucursal_id) {
    throw new ForbiddenException('El recurso pertenece a otra sucursal');
  }
}

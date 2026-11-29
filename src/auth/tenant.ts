import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { JwtPayload } from './auth.types';

/** Lo que un usuario puede ver: todo (superadmin) o ciertas empresas y, a veces, una sola sucursal. */
export interface Alcance {
  todo: boolean;
  tenants: string[];
  /** Si viene, el usuario está limitado a esta sucursal. */
  sucursal_id: string | null;
}

export function alcanceDe(user: JwtPayload): Alcance {
  if (user.rol === 'superadmin') return { todo: true, tenants: [], sucursal_id: null };
  if (user.rol === 'admin_empresa') {
    return { todo: false, tenants: user.tenants ?? [], sucursal_id: null };
  }
  return {
    todo: false,
    tenants: user.tenant_id ? [user.tenant_id] : [],
    // Sin sucursal asignada no ve nada (valor que nunca coincide)
    sucursal_id: user.alcance === 'EMPRESA' ? null : user.sucursal_id ?? '__sin_sucursal__',
  };
}

/** 403 si el recurso es de una empresa fuera del alcance del usuario. */
export function assertTenant(user: JwtPayload, tenantId: string | null | undefined): void {
  const a = alcanceDe(user);
  if (a.todo) return;
  if (!tenantId || !a.tenants.includes(tenantId)) {
    throw new ForbiddenException('El recurso pertenece a otra empresa');
  }
}

/** Igual que assertTenant y, si el usuario está limitado a una sucursal, exige esa sucursal. */
export function assertSucursal(
  user: JwtPayload,
  tenantId: string | null | undefined,
  sucursalId: string | null | undefined,
): void {
  assertTenant(user, tenantId);
  const a = alcanceDe(user);
  if (a.sucursal_id && sucursalId !== a.sucursal_id) {
    throw new ForbiddenException('El recurso pertenece a otra sucursal');
  }
}

/** Empresa/sucursal que el usuario pide ver (query o contexto activo del front). */
export interface Pedido {
  tenant_id?: string | null;
  sucursal_id?: string | null;
}

/**
 * Filtro de listados acotado al alcance del usuario.
 * - superadmin: lo que pida (vacío = todo).
 * - administrador: una de sus empresas (obligatoria si tiene varias).
 * - supervisor: su empresa; su sucursal o, con alcance EMPRESA, la que pida.
 */
export function filtroAlcance(
  user: JwtPayload,
  pedido: Pedido = {},
): { tenant_id?: string; sucursal_id?: string } {
  const a = alcanceDe(user);
  if (a.todo) {
    return {
      ...(pedido.tenant_id && { tenant_id: pedido.tenant_id }),
      ...(pedido.sucursal_id && { sucursal_id: pedido.sucursal_id }),
    };
  }

  let tenantId = pedido.tenant_id ?? undefined;
  if (!tenantId) {
    if (a.tenants.length === 1) tenantId = a.tenants[0];
    else if (a.tenants.length === 0) throw new ForbiddenException('Tu usuario no tiene empresa asignada');
    else throw new BadRequestException('Selecciona la empresa');
  }
  assertTenant(user, tenantId);

  if (a.sucursal_id && pedido.sucursal_id && pedido.sucursal_id !== a.sucursal_id) {
    throw new ForbiddenException('El recurso pertenece a otra sucursal');
  }
  const sucursalId = a.sucursal_id ?? pedido.sucursal_id ?? undefined;
  return { tenant_id: tenantId, ...(sucursalId && { sucursal_id: sucursalId }) };
}

/** true si el usuario ve todas las sucursales de la empresa (superadmin, admin o supervisor EMPRESA). */
export function veTodaLaEmpresa(user: JwtPayload): boolean {
  return alcanceDe(user).sucursal_id === null;
}

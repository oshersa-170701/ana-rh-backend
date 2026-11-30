import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { JwtPayload } from './auth.types';

/**
 * Lo que un usuario puede ver: todo (superadmin) o ciertas empresas; en cada
 * empresa, todas sus sucursales (null) o solo algunas.
 */
export interface Alcance {
  todo: boolean;
  tenants: string[];
  /** tenant_id → null (todas las sucursales) o lista de sucursales permitidas. */
  sucursales: Record<string, string[] | null>;
}

export function alcanceDe(user: JwtPayload): Alcance {
  if (user.rol === 'superadmin') return { todo: true, tenants: [], sucursales: {} };

  if (user.rol === 'admin_empresa') {
    const tenants = user.tenants ?? [];
    return { todo: false, tenants, sucursales: Object.fromEntries(tenants.map((t) => [t, null])) };
  }

  const sucursales: Record<string, string[] | null> = {};
  for (const a of user.alcances ?? []) {
    if (a.sucursal_id === null) sucursales[a.tenant_id] = null;
    else if (sucursales[a.tenant_id] !== null) {
      sucursales[a.tenant_id] = [...(sucursales[a.tenant_id] ?? []), a.sucursal_id];
    }
  }
  return { todo: false, tenants: Object.keys(sucursales), sucursales };
}

/** null = todas las sucursales de esa empresa; [] = ninguna. */
export function sucursalesPermitidas(user: JwtPayload, tenantId: string): string[] | null {
  const a = alcanceDe(user);
  if (a.todo) return null;
  return tenantId in a.sucursales ? a.sucursales[tenantId] : [];
}

/** 403 si el recurso es de una empresa fuera del alcance del usuario. */
export function assertTenant(user: JwtPayload, tenantId: string | null | undefined): void {
  const a = alcanceDe(user);
  if (a.todo) return;
  if (!tenantId || !a.tenants.includes(tenantId)) {
    throw new ForbiddenException('El recurso pertenece a otra empresa');
  }
}

/** Igual que assertTenant y, si en esa empresa solo ve ciertas sucursales, exige una de ellas. */
export function assertSucursal(
  user: JwtPayload,
  tenantId: string | null | undefined,
  sucursalId: string | null | undefined,
): void {
  assertTenant(user, tenantId);
  const permitidas = sucursalesPermitidas(user, tenantId!);
  if (permitidas && (!sucursalId || !permitidas.includes(sucursalId))) {
    throw new ForbiddenException('El recurso pertenece a otra sucursal');
  }
}

/** true si ve todas las sucursales de esa empresa (o de todas sus empresas, sin tenantId). */
export function veTodaLaEmpresa(user: JwtPayload, tenantId?: string | null): boolean {
  const a = alcanceDe(user);
  if (a.todo) return true;
  if (tenantId) return a.tenants.includes(tenantId) && a.sucursales[tenantId] === null;
  return a.tenants.length > 0 && a.tenants.every((t) => a.sucursales[t] === null);
}

/** Empresa/sucursal que el usuario pide ver (query o contexto activo del front). */
export interface Pedido {
  tenant_id?: string | null;
  sucursal_id?: string | null;
}

/** Empresa pedida o, si solo tiene una, esa. */
export function empresaDelPedido(user: JwtPayload, pedido: Pedido): string {
  const a = alcanceDe(user);
  let tenantId = pedido.tenant_id ?? undefined;
  if (!tenantId) {
    if (a.tenants.length === 1) tenantId = a.tenants[0];
    else if (a.tenants.length === 0) throw new ForbiddenException('Tu usuario no tiene empresa asignada');
    else throw new BadRequestException('Selecciona la empresa');
  }
  assertTenant(user, tenantId);
  return tenantId;
}

/**
 * Filtro de listados acotado al alcance del usuario.
 * - superadmin: lo que pida (vacío = todo).
 * - administrador / supervisor: una de sus empresas (obligatoria si tiene
 *   varias) y, si en esa empresa solo ve ciertas sucursales, una de ellas
 *   (obligatoria si son varias).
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

  const tenantId = empresaDelPedido(user, pedido);
  const permitidas = a.sucursales[tenantId];
  if (permitidas === null) {
    return { tenant_id: tenantId, ...(pedido.sucursal_id && { sucursal_id: pedido.sucursal_id }) };
  }
  if (pedido.sucursal_id) {
    if (!permitidas.includes(pedido.sucursal_id)) {
      throw new ForbiddenException('El recurso pertenece a otra sucursal');
    }
    return { tenant_id: tenantId, sucursal_id: pedido.sucursal_id };
  }
  if (permitidas.length === 1) return { tenant_id: tenantId, sucursal_id: permitidas[0] };
  throw new BadRequestException('Selecciona la sucursal');
}

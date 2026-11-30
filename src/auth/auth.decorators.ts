import {
  createParamDecorator,
  ExecutionContext,
  SetMetadata,
} from '@nestjs/common';
import { JwtPayload, Rol } from './auth.types';

export const IS_PUBLIC_KEY = 'isPublic';
/** Marca un endpoint como accesible sin token (login, kiosco). */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

export const ROLES_KEY = 'roles';
/** Restringe un endpoint (o controller completo) a los roles indicados. */
export const Roles = (...roles: Rol[]) => SetMetadata(ROLES_KEY, roles);

/** Inyecta el payload del JWT ya verificado. */
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): JwtPayload =>
    ctx.switchToHttp().getRequest().user,
);

/**
 * Empresa y sucursal activas que el front envía en los headers
 * `X-Empresa-Id` / `X-Sucursal-Id`. Son solo una preferencia: siempre se
 * validan contra el alcance del usuario (filtroAlcance / AlcanceService).
 */
export const Contexto = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): { tenant_id?: string; sucursal_id?: string } => {
    const h = ctx.switchToHttp().getRequest().headers ?? {};
    const uuid = (v: unknown) =>
      typeof v === 'string' && /^[0-9a-f-]{36}$/i.test(v) ? v : undefined;
    return { tenant_id: uuid(h['x-empresa-id']), sucursal_id: uuid(h['x-sucursal-id']) };
  },
);

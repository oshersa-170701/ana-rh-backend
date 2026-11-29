import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { DataSource } from 'typeorm';
import { IS_PUBLIC_KEY, ROLES_KEY } from './auth.decorators';
import { JwtPayload, Rol } from './auth.types';

/**
 * Guard global: exige un JWT válido en `Authorization: Bearer <token>`
 * salvo en endpoints marcados con @Public(), y aplica @Roles().
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly reflector: Reflector,
    private readonly dataSource: DataSource,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, targets)) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const [tipo, token] = (request.headers.authorization ?? '').split(' ');
    if (tipo !== 'Bearer' || !token) {
      throw new UnauthorizedException('Sesión requerida');
    }

    let payload: JwtPayload;
    try {
      payload = await this.jwt.verifyAsync<JwtPayload>(token);
    } catch {
      throw new UnauthorizedException('Sesión inválida o expirada');
    }
    request.user = await this.resolverSesion(payload);

    const roles = this.reflector.getAllAndOverride<Rol[]>(ROLES_KEY, targets);
    if (roles?.length && !roles.includes(payload.rol)) {
      throw new ForbiddenException('No tienes permisos para esta acción');
    }
    return true;
  }

  /**
   * Recarga desde la base quién es el usuario y qué puede ver. Si lo dieron
   * de baja, le quitaron el acceso o le cambiaron el rol, la sesión deja de
   * valer de inmediato.
   */
  private async resolverSesion(payload: JwtPayload): Promise<JwtPayload> {
    const invalida = () => new UnauthorizedException('Tu acceso cambió, vuelve a iniciar sesión');

    if (payload.rol === 'superadmin' || payload.rol === 'admin_empresa') {
      const [u] = await this.dataSource.query(
        'SELECT rol, activo FROM usuarios WHERE id = ? LIMIT 1',
        [payload.sub],
      );
      if (!u || !Number(u.activo) || u.rol !== payload.rol) throw invalida();
      if (payload.rol === 'superadmin') return { sub: payload.sub, rol: 'superadmin' };
      const empresas: { tenant_id: string }[] = await this.dataSource.query(
        'SELECT tenant_id FROM usuarios_empresas WHERE usuario_id = ?',
        [payload.sub],
      );
      return { sub: payload.sub, rol: 'admin_empresa', tenants: empresas.map((e) => e.tenant_id) };
    }

    if (payload.rol === 'admin_sucursal') {
      const [e] = await this.dataSource.query(
        'SELECT tenant_id, sucursal_id, estatus, acceso_activo, user FROM empleados WHERE id = ? LIMIT 1',
        [payload.sub],
      );
      if (!e || !Number(e.estatus) || !Number(e.acceso_activo) || !e.user) throw invalida();
      // Empresas/sucursales que supervisa (solo las vigentes y de empresas/sucursales activas)
      const alcances: { tenant_id: string; sucursal_id: string | null }[] = await this.dataSource.query(
        `SELECT a.tenant_id, a.sucursal_id
           FROM supervisor_alcances a
           JOIN empresas em ON em.id = a.tenant_id AND em.estatus = 1
           LEFT JOIN sucursales s ON s.id = a.sucursal_id
          WHERE a.empleado_id = ? AND a.inactivado_at IS NULL
            AND (a.sucursal_id IS NULL OR s.activo = 1)`,
        [payload.sub],
      );
      return {
        sub: payload.sub,
        rol: 'admin_sucursal',
        tenant_id: e.tenant_id,
        sucursal_id: e.sucursal_id,
        alcances: alcances.map((a) => ({ tenant_id: a.tenant_id, sucursal_id: a.sucursal_id ?? null })),
      };
    }
    throw invalida();
  }
}

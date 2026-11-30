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

    if (payload.rol === 'superadmin') {
      const [u] = await this.dataSource.query(
        'SELECT rol, activo FROM usuarios WHERE id = ? LIMIT 1',
        [payload.sub],
      );
      if (!u || !Number(u.activo) || u.rol !== 'superadmin') throw invalida();
      return { sub: payload.sub, rol: 'superadmin' };
    }

    // Administrador y supervisor son empleados; su tipo de acceso debe seguir siendo el mismo
    if (payload.rol === 'admin_empresa' || payload.rol === 'admin_sucursal') {
      const [e] = await this.dataSource.query(
        'SELECT tenant_id, sucursal_id, estatus, acceso_activo, user, tipo_acceso FROM empleados WHERE id = ? LIMIT 1',
        [payload.sub],
      );
      const tipoEsperado = payload.rol === 'admin_empresa' ? 'ADMINISTRADOR' : 'SUPERVISOR';
      if (!e || !Number(e.estatus) || !Number(e.acceso_activo) || !e.user || e.tipo_acceso !== tipoEsperado) {
        throw invalida();
      }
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
      if (payload.rol === 'admin_sucursal') {
        // El supervisor solo conserva empresas de sus administradores activos
        // (sin administrador asignado: lo maneja directo el superadmin)
        const jefes: { tenant_id: string }[] = await this.dataSource.query(
          `SELECT DISTINCT aa.tenant_id
             FROM supervisor_jefes j
             JOIN empleados ad ON ad.id = j.admin_id AND ad.estatus = 1 AND ad.acceso_activo = 1
             JOIN supervisor_alcances aa ON aa.empleado_id = ad.id AND aa.inactivado_at IS NULL
            WHERE j.supervisor_id = ? AND j.inactivado_at IS NULL`,
          [payload.sub],
        );
        const [{ ligas }] = await this.dataSource.query(
          'SELECT COUNT(*) AS ligas FROM supervisor_jefes WHERE supervisor_id = ? AND inactivado_at IS NULL',
          [payload.sub],
        );
        if (Number(ligas) > 0) {
          const empresas = new Set(jefes.map((j) => j.tenant_id));
          alcances.splice(0, alcances.length, ...alcances.filter((a) => empresas.has(a.tenant_id)));
        }
      }
      if (payload.rol === 'admin_empresa') {
        // El administrador siempre ve empresas completas
        return {
          sub: payload.sub,
          rol: 'admin_empresa',
          tenant_id: e.tenant_id,
          sucursal_id: e.sucursal_id,
          tenants: [...new Set(alcances.map((a) => a.tenant_id))],
        };
      }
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

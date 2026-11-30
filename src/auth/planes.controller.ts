import { Controller, Get } from '@nestjs/common';
import { Contexto, CurrentUser, Roles } from './auth.decorators';
import type { JwtPayload } from './auth.types';
import { empresaDelPedido } from './tenant';
import { PLANES, PlanesService } from './planes.service';

@Controller('planes')
export class PlanesController {
  constructor(private readonly planes: PlanesService) {}

  /** Catálogo de planes (para el formulario del superadmin). */
  @Roles('superadmin')
  @Get()
  catalogo() {
    return Object.entries(PLANES).map(([codigo, p]) => ({ codigo, ...p }));
  }

  /**
   * Plan de la empresa activa del usuario y qué funciones incluye.
   * plan null = empresa sin administrador (sin restricciones de plan).
   */
  @Roles('superadmin', 'admin_empresa', 'admin_sucursal')
  @Get('actual')
  async actual(@CurrentUser() user: JwtPayload, @Contexto() ctx: { tenant_id?: string; sucursal_id?: string }) {
    let tenantId: string | undefined;
    try {
      tenantId = user.rol === 'superadmin' ? ctx.tenant_id : empresaDelPedido(user, { tenant_id: ctx.tenant_id });
    } catch {
      tenantId = undefined;
    }
    const plan = await this.planes.planDeEmpresa(tenantId);
    return {
      tenant_id: tenantId ?? null,
      plan: plan?.plan ?? null,
      nombre: plan?.nombre ?? null,
      limite_empleados: plan?.limite_empleados ?? null,
      funciones: plan?.funciones ?? { incidencias: true, horasExtra: true, nomina: true },
    };
  }
}

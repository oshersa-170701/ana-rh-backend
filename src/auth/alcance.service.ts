import { BadRequestException, Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { JwtPayload } from './auth.types';
import { alcanceDe, assertSucursal, Pedido } from './tenant';

/**
 * Valida contra la base a qué empresa/sucursal va un registro nuevo
 * (empleado, horario, día inhábil...), según el alcance del usuario.
 */
@Injectable()
export class AlcanceService {
  constructor(private readonly dataSource: DataSource) {}

  /**
   * - Supervisor de sucursal: siempre su empresa y sucursal.
   * - Supervisor de empresa: su empresa y la sucursal indicada.
   * - Administrador / superadmin: la empresa y sucursal indicadas (dentro de su alcance).
   * La sucursal debe pertenecer a la empresa.
   */
  async destino(
    user: JwtPayload,
    pedido: Pedido,
    opciones: { requiereSucursal?: boolean } = {},
  ): Promise<{ tenant_id: string; sucursal_id: string | null }> {
    const requiereSucursal = opciones.requiereSucursal ?? true;
    const a = alcanceDe(user);

    if (!a.todo && a.sucursal_id) {
      return { tenant_id: user.tenant_id!, sucursal_id: a.sucursal_id };
    }

    let tenantId = pedido.tenant_id ?? null;
    if (user.rol === 'admin_sucursal') tenantId = user.tenant_id ?? null;
    else if (!tenantId && !a.todo && a.tenants.length === 1) tenantId = a.tenants[0];
    if (!tenantId) throw new BadRequestException('Selecciona la empresa');

    const sucursalId = pedido.sucursal_id ?? null;
    if (requiereSucursal && !sucursalId) throw new BadRequestException('Selecciona la sucursal');

    assertSucursal(user, tenantId, sucursalId);
    if (sucursalId) await this.validarSucursal(tenantId, sucursalId);
    return { tenant_id: tenantId, sucursal_id: sucursalId };
  }

  /** 400 si la sucursal no existe o es de otra empresa. */
  async validarSucursal(tenantId: string, sucursalId: string): Promise<void> {
    const filas: unknown[] = await this.dataSource.query(
      'SELECT 1 FROM sucursales WHERE id = ? AND tenant_id = ? LIMIT 1',
      [sucursalId, tenantId],
    );
    if (!filas.length) throw new BadRequestException('La sucursal no pertenece a esa empresa');
  }
}

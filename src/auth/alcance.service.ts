import { BadRequestException, Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { JwtPayload } from './auth.types';
import { alcanceDe, assertSucursal, empresaDelPedido, Pedido } from './tenant';

/**
 * Valida contra la base a qué empresa/sucursal va un registro nuevo
 * (empleado, horario, día inhábil...), según el alcance del usuario.
 */
@Injectable()
export class AlcanceService {
  constructor(private readonly dataSource: DataSource) {}

  /**
   * Empresa indicada (o la única que tiene) y sucursal indicada (o la única
   * que tiene en esa empresa), siempre dentro del alcance del usuario. La
   * sucursal debe pertenecer a la empresa.
   */
  async destino(
    user: JwtPayload,
    pedido: Pedido,
    opciones: { requiereSucursal?: boolean } = {},
  ): Promise<{ tenant_id: string; sucursal_id: string | null }> {
    const requiereSucursal = opciones.requiereSucursal ?? true;
    const a = alcanceDe(user);

    let tenantId: string;
    if (a.todo) {
      if (!pedido.tenant_id) throw new BadRequestException('Selecciona la empresa');
      tenantId = pedido.tenant_id;
    } else {
      tenantId = empresaDelPedido(user, pedido);
    }

    const permitidas = a.todo ? null : a.sucursales[tenantId];
    let sucursalId = pedido.sucursal_id ?? null;
    if (!sucursalId && requiereSucursal && permitidas?.length === 1) sucursalId = permitidas[0];
    if (requiereSucursal && !sucursalId) throw new BadRequestException('Selecciona la sucursal');

    if (sucursalId) {
      assertSucursal(user, tenantId, sucursalId);
      await this.validarSucursal(tenantId, sucursalId);
    }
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

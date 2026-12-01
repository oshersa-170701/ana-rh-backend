import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Put } from '@nestjs/common';
import { Type } from 'class-transformer';
import { IsBoolean, IsDateString, IsInt, IsNotEmpty, IsNumber, IsObject, IsOptional, IsString, IsUUID, MaxLength, Min } from 'class-validator';
import { Contexto, CurrentUser, Roles } from '../auth/auth.decorators';
import type { JwtPayload } from '../auth/auth.types';
import { alcanceDe, sucursalesPermitidas } from '../auth/tenant';
import { FUNCIONES, MODULOS, PERMISOS, PlanesService } from './planes.service';

export class PlanDto {
  @IsString() @IsNotEmpty() @MaxLength(100)
  nombre!: string;

  @IsOptional() @IsString() @MaxLength(1000)
  descripcion?: string;

  @IsOptional() @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0)
  precio_configuracion?: number;

  @IsOptional() @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0)
  precio_mensual?: number;

  @IsOptional() @Type(() => Number) @IsInt() @Min(1)
  limite_empleados?: number;

  /** { personal: true, nomina: false, ... } */
  @IsOptional() @IsObject()
  funciones?: Record<string, boolean>;
}

export class ActualizarPlanDto {
  @IsOptional() @IsString() @IsNotEmpty() @MaxLength(100)
  nombre?: string;

  @IsOptional() @IsString() @MaxLength(1000)
  descripcion?: string;

  @IsOptional() @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0)
  precio_configuracion?: number;

  @IsOptional() @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0)
  precio_mensual?: number;

  @IsOptional() @Type(() => Number) @IsInt() @Min(1)
  limite_empleados?: number;

  @IsOptional() @IsObject()
  funciones?: Record<string, boolean>;
}

export class EstadoPlanDto {
  @IsBoolean()
  activo!: boolean;
}

export class AsignarPlanDto {
  @IsUUID('all')
  plan_id!: string;

  /** Fecha de vencimiento (YYYY-MM-DD); vacío = sin vencimiento. */
  @IsOptional() @IsDateString()
  vigente_hasta?: string | null;

  @IsOptional() @IsString() @MaxLength(255)
  notas?: string;
}

@Controller('planes')
export class PlanesController {
  constructor(private readonly planes: PlanesService) {}

  /** Módulos y funciones que se pueden activar en un plan. */
  @Roles('superadmin')
  @Get('catalogo-permisos')
  catalogoPermisos() {
    return {
      modulos: Object.entries(MODULOS).map(([clave, nombre]) => ({ clave, nombre })),
      funciones: Object.entries(FUNCIONES).map(([clave, nombre]) => ({ clave, nombre })),
    };
  }

  /**
   * Plan y permisos de la empresa/sucursal activa del usuario (para mostrar u
   * ocultar módulos). Sin plan = todo permitido.
   */
  @Roles('superadmin', 'admin_empresa', 'admin_sucursal')
  @Get('actual')
  async actual(@CurrentUser() user: JwtPayload, @Contexto() ctx: { tenant_id?: string; sucursal_id?: string }) {
    if (user.rol === 'superadmin') {
      return { tenant_id: ctx.tenant_id ?? null, sucursal_id: null, plan: null, permisos: Object.fromEntries(PERMISOS.map((p) => [p, true])) };
    }
    const a = alcanceDe(user);
    const tenantId = ctx.tenant_id && a.tenants.includes(ctx.tenant_id) ? ctx.tenant_id : a.tenants.length === 1 ? a.tenants[0] : null;
    let sucursalId: string | null = null;
    let visibles: string[] | null = null;
    if (tenantId) {
      visibles = sucursalesPermitidas(user, tenantId);
      if (ctx.sucursal_id && (!visibles || visibles.includes(ctx.sucursal_id))) sucursalId = ctx.sucursal_id;
      else if (visibles?.length === 1) sucursalId = visibles[0];
    }
    const r = await this.planes.permisosContexto(tenantId, sucursalId, visibles);
    return { tenant_id: tenantId, sucursal_id: sucursalId, ...r };
  }

  // ── Catálogo de planes (superadmin) ────────────────────────

  @Roles('superadmin')
  @Get()
  listar() {
    return this.planes.listar();
  }

  @Roles('superadmin')
  @Post()
  crear(@Body() dto: PlanDto) {
    return this.planes.crear(dto as any);
  }

  /** Sucursales con su plan vigente (para asignar). */
  @Roles('superadmin')
  @Get('sucursales')
  sucursales() {
    return this.planes.sucursales();
  }

  @Roles('superadmin')
  @Put('sucursales/:id')
  asignar(@Param('id', ParseUUIDPipe) id: string, @Body() dto: AsignarPlanDto, @CurrentUser() user: JwtPayload) {
    return this.planes.asignar(id, dto, user);
  }

  /** Deja la sucursal sin plan (la asignación queda en el historial). */
  @Roles('superadmin')
  @Patch('sucursales/:id/quitar')
  quitar(@Param('id', ParseUUIDPipe) id: string) {
    return this.planes.quitar(id);
  }

  @Roles('superadmin')
  @Patch(':id')
  actualizar(@Param('id', ParseUUIDPipe) id: string, @Body() dto: ActualizarPlanDto) {
    return this.planes.actualizar(id, dto as any);
  }

  /** Nunca se borra: se inactiva. */
  @Roles('superadmin')
  @Patch(':id/estado')
  estado(@Param('id', ParseUUIDPipe) id: string, @Body() dto: EstadoPlanDto) {
    return this.planes.cambiarEstado(id, dto.activo);
  }
}

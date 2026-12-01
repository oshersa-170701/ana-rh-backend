import {
  BadRequestException,
  Body,
  ForbiddenException,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { CalendarioService } from './calendario.service';
import { PlanesService } from '../planes/planes.service';
import { TipoExcepcion, TipoInhabil } from './entities/calendario.entities';
import { Contexto, CurrentUser, Roles } from '../auth/auth.decorators';
import type { JwtPayload } from '../auth/auth.types';
import { assertSucursal, assertTenant, empresaDelPedido, filtroAlcance, veTodaLaEmpresa } from '../auth/tenant';
import { AlcanceService } from '../auth/alcance.service';

const FECHA = /^\d{4}-\d{2}-\d{2}$/;

class RangoDto {
  @Matches(FECHA, { message: 'desde debe tener formato YYYY-MM-DD' })
  desde!: string;

  @Matches(FECHA, { message: 'hasta debe tener formato YYYY-MM-DD' })
  hasta!: string;

  @IsOptional()
  @IsUUID('all')
  tenant_id?: string;

  @IsOptional()
  @IsUUID('all')
  sucursal_id?: string;

  @IsOptional()
  @IsUUID('all')
  empleado_id?: string;
}

class CrearInhabilDto {
  @Matches(FECHA, { message: 'La fecha debe tener formato YYYY-MM-DD' })
  fecha!: string;

  @IsString()
  @IsNotEmpty({ message: 'Ponle un nombre (ej. "Inventario anual")' })
  @MaxLength(120)
  nombre!: string;

  @IsOptional()
  @IsEnum(TipoInhabil)
  tipo?: TipoInhabil;

  @IsOptional()
  @IsBoolean()
  se_paga?: boolean;

  /** Empresa del día (vacío con el contexto activo o la única que administra). */
  @IsOptional()
  @IsUUID('all')
  tenant_id?: string;

  /** Sucursal del día (vacío con el contexto activo). Superadmin: vacío = toda la empresa. */
  @IsOptional()
  @IsUUID('all')
  sucursal_id?: string;

  /** Administrador / supervisor: EMPRESA (todas las sucursales) o SUCURSAL. */
  @IsOptional()
  @IsEnum(['EMPRESA', 'SUCURSAL'], { message: 'alcance debe ser EMPRESA o SUCURSAL' })
  alcance?: 'EMPRESA' | 'SUCURSAL';
}

class FestivosDto {
  /** Empresa (vacío con el contexto activo o la única que administra). */
  @IsOptional()
  @IsUUID('all', { message: 'Selecciona la empresa' })
  tenant_id?: string;

  @Type(() => Number)
  @IsInt()
  @Min(2020)
  @Max(2100)
  anio!: number;
}

class CrearExcepcionDto {
  @IsUUID('all')
  empleado_id!: string;

  @Matches(FECHA, { message: 'La fecha debe tener formato YYYY-MM-DD' })
  fecha!: string;

  @IsEnum(TipoExcepcion, { message: 'Tipo de excepción inválido' })
  tipo!: TipoExcepcion;

  @IsOptional()
  @IsBoolean()
  con_goce?: boolean;

  @IsOptional()
  @IsUUID('all')
  horario_id?: string;

  @IsOptional()
  @Matches(FECHA, { message: 'repone_fecha debe tener formato YYYY-MM-DD' })
  repone_fecha?: string;

  @IsString()
  @MinLength(10, { message: 'Explica el motivo (mínimo 10 caracteres)' })
  @MaxLength(500)
  motivo!: string;
}

/**
 * Calendario laboral: días inhábiles (empresa o sucursal) y excepciones por
 * empleado. Los días de toda la empresa y los festivos oficiales los
 * administran el superadmin, el administrador y el supervisor con alcance de
 * empresa; el supervisor de sucursal solo registra días de su sucursal.
 */
@Roles('superadmin', 'admin_empresa', 'admin_sucursal')
@Controller('calendario')
export class CalendarioController {
  constructor(
    private readonly calendarioService: CalendarioService,
    private readonly alcanceService: AlcanceService,
    private readonly planes: PlanesService,
  ) {}

  // ── Días inhábiles ────────────────────────────────────────

  @Get('inhabiles')
  async listarInhabiles(
    @Query() q: RangoDto,
    @CurrentUser() user: JwtPayload,
    @Contexto() ctx: { tenant_id?: string; sucursal_id?: string },
  ) {
    const filtro = filtroAlcance(user, {
      tenant_id: q.tenant_id ?? ctx.tenant_id,
      sucursal_id: q.sucursal_id ?? ctx.sucursal_id,
    });
    await this.planes.exigirEnAlcance(user, filtro.tenant_id, filtro.sucursal_id, 'calendario');
    return this.calendarioService.listarInhabiles({ desde: q.desde, hasta: q.hasta, ...filtro });
  }

  @Post('inhabiles')
  async crearInhabil(
    @Body() dto: CrearInhabilDto,
    @CurrentUser() user: JwtPayload,
    @Contexto() ctx: { tenant_id?: string; sucursal_id?: string },
  ) {
    // Superadmin: sin sucursal = toda la empresa. Los demás lo indican con alcance.
    const deEmpresa = user.rol === 'superadmin' ? !dto.sucursal_id : dto.alcance === 'EMPRESA';
    if (deEmpresa && user.rol !== 'superadmin') {
      const tenantId = empresaDelPedido(user, { tenant_id: dto.tenant_id ?? ctx.tenant_id });
      if (!veTodaLaEmpresa(user, tenantId)) {
        throw new ForbiddenException('Solo puedes registrar días de las sucursales que supervisas');
      }
    }
    const destino = await this.alcanceService.destino(
      user,
      {
        tenant_id: dto.tenant_id ?? ctx.tenant_id,
        sucursal_id: deEmpresa ? null : dto.sucursal_id ?? ctx.sucursal_id,
      },
      { requiereSucursal: !deEmpresa },
    );
    await this.planes.exigirEnAlcance(user, destino.tenant_id, deEmpresa ? null : destino.sucursal_id, 'calendario');
    return this.calendarioService.crearInhabil(
      {
        tenant_id: destino.tenant_id,
        sucursal_id: deEmpresa ? null : destino.sucursal_id,
        fecha: dto.fecha,
        nombre: dto.nombre,
        tipo: dto.tipo ?? TipoInhabil.CIERRE,
        se_paga: dto.se_paga ?? true,
      },
      user,
    );
  }

  @Post('inhabiles/festivos-oficiales')
  async cargarFestivos(
    @Body() dto: FestivosDto,
    @CurrentUser() user: JwtPayload,
    @Contexto() ctx: { tenant_id?: string; sucursal_id?: string },
  ) {
    const tenantId = user.rol === 'superadmin'
      ? dto.tenant_id
      : empresaDelPedido(user, { tenant_id: dto.tenant_id ?? ctx.tenant_id });
    if (!tenantId) throw new BadRequestException('Selecciona la empresa');
    if (!veTodaLaEmpresa(user, tenantId)) {
      throw new ForbiddenException('Los festivos de la empresa los carga quien supervisa toda la empresa');
    }
    await this.planes.exigirEnAlcance(user, tenantId, null, 'calendario');
    return this.calendarioService.cargarFestivosOficiales(tenantId, dto.anio, user);
  }

  @Delete('inhabiles/:id')
  async eliminarInhabil(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    const dia = await this.calendarioService.obtenerInhabil(id);
    if (dia.sucursal_id) {
      assertSucursal(user, dia.tenant_id, dia.sucursal_id);
    } else {
      // Días de toda la empresa: solo quien ve toda la empresa
      assertTenant(user, dia.tenant_id);
      if (!veTodaLaEmpresa(user, dia.tenant_id)) {
        throw new ForbiddenException('Los días de toda la empresa los quita el administrador');
      }
    }
    await this.planes.exigirEnAlcance(user, dia.tenant_id, dia.sucursal_id, 'calendario');
    return this.calendarioService.eliminarInhabil(dia);
  }

  // ── Excepciones por empleado ──────────────────────────────

  @Get('excepciones')
  async listarExcepciones(@Query() q: RangoDto, @CurrentUser() user: JwtPayload) {
    if (!q.empleado_id) throw new BadRequestException('Indica el empleado_id');
    const empleado = await this.calendarioService.obtenerEmpleado(q.empleado_id);
    assertSucursal(user, empleado.tenant_id, empleado.sucursal_id);
    await this.planes.exigirEnSucursal(user, empleado.sucursal_id, 'calendario');
    return this.calendarioService.listarExcepciones({ empleadoIds: [empleado.id], desde: q.desde, hasta: q.hasta });
  }

  @Post('excepciones')
  async crearExcepcion(@Body() dto: CrearExcepcionDto, @CurrentUser() user: JwtPayload) {
    const empleado = await this.calendarioService.obtenerEmpleado(dto.empleado_id);
    assertSucursal(user, empleado.tenant_id, empleado.sucursal_id);
    await this.planes.exigirEnSucursal(user, empleado.sucursal_id, 'calendario');
    return this.calendarioService.crearExcepcion(empleado, dto, user);
  }

  @Delete('excepciones/:id')
  async eliminarExcepcion(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    const x = await this.calendarioService.obtenerExcepcion(id);
    const empleado = await this.calendarioService.obtenerEmpleado(x.empleado_id);
    assertSucursal(user, empleado.tenant_id, empleado.sucursal_id);
    await this.planes.exigirEnSucursal(user, empleado.sucursal_id, 'calendario');
    return this.calendarioService.eliminarExcepcion(x);
  }

  // ── Historial de horarios de un empleado ──────────────────

  @Get('historial-horarios/:empleadoId')
  async historial(@Param('empleadoId') empleadoId: string, @CurrentUser() user: JwtPayload) {
    const empleado = await this.calendarioService.obtenerEmpleado(empleadoId);
    assertSucursal(user, empleado.tenant_id, empleado.sucursal_id);
    await this.planes.exigirEnSucursal(user, empleado.sucursal_id, 'horarios');
    return this.calendarioService.historialHorarios(empleadoId);
  }
}

import {
  BadRequestException,
  Body,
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
import { TipoExcepcion, TipoInhabil } from './entities/calendario.entities';
import { CurrentUser, Roles } from '../auth/auth.decorators';
import type { JwtPayload } from '../auth/auth.types';
import { assertSucursal, assertTenant } from '../auth/tenant';

const FECHA = /^\d{4}-\d{2}-\d{2}$/;

class RangoDto {
  @Matches(FECHA, { message: 'desde debe tener formato YYYY-MM-DD' })
  desde!: string;

  @Matches(FECHA, { message: 'hasta debe tener formato YYYY-MM-DD' })
  hasta!: string;

  @IsOptional()
  @IsUUID('4')
  tenant_id?: string;

  @IsOptional()
  @IsUUID('4')
  sucursal_id?: string;

  @IsOptional()
  @IsUUID('4')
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

  /** Superadmin: empresa del día. El supervisor siempre usa la suya. */
  @IsOptional()
  @IsUUID('4')
  tenant_id?: string;

  /** Vacío = toda la empresa (solo superadmin). El supervisor siempre usa su sucursal. */
  @IsOptional()
  @IsUUID('4')
  sucursal_id?: string;
}

class FestivosDto {
  @IsUUID('4', { message: 'Selecciona la empresa' })
  tenant_id!: string;

  @Type(() => Number)
  @IsInt()
  @Min(2020)
  @Max(2100)
  anio!: number;
}

class CrearExcepcionDto {
  @IsUUID('4')
  empleado_id!: string;

  @Matches(FECHA, { message: 'La fecha debe tener formato YYYY-MM-DD' })
  fecha!: string;

  @IsEnum(TipoExcepcion, { message: 'Tipo de excepción inválido' })
  tipo!: TipoExcepcion;

  @IsOptional()
  @IsBoolean()
  con_goce?: boolean;

  @IsOptional()
  @IsUUID('4')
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
 * empleado. El supervisor opera solo sobre su sucursal; los inhábiles de toda
 * la empresa y la carga de festivos oficiales son del superadmin.
 */
@Roles('superadmin', 'admin_sucursal')
@Controller('calendario')
export class CalendarioController {
  constructor(private readonly calendarioService: CalendarioService) {}

  // ── Días inhábiles ────────────────────────────────────────

  @Get('inhabiles')
  listarInhabiles(@Query() q: RangoDto, @CurrentUser() user: JwtPayload) {
    if (user.rol !== 'superadmin') {
      return this.calendarioService.listarInhabiles({
        desde: q.desde,
        hasta: q.hasta,
        tenant_id: user.tenant_id ?? '__sin_tenant__',
        sucursal_id: user.sucursal_id ?? '__sin_sucursal__',
      });
    }
    return this.calendarioService.listarInhabiles({
      desde: q.desde,
      hasta: q.hasta,
      tenant_id: q.tenant_id,
      sucursal_id: q.sucursal_id,
    });
  }

  @Post('inhabiles')
  async crearInhabil(@Body() dto: CrearInhabilDto, @CurrentUser() user: JwtPayload) {
    let tenantId: string;
    let sucursalId: string | null;
    if (user.rol === 'superadmin') {
      if (!dto.tenant_id) throw new BadRequestException('Selecciona la empresa');
      tenantId = dto.tenant_id;
      sucursalId = dto.sucursal_id ?? null;
    } else {
      // El supervisor solo registra inhábiles de su propia sucursal
      tenantId = user.tenant_id!;
      sucursalId = user.sucursal_id!;
    }
    return this.calendarioService.crearInhabil(
      {
        tenant_id: tenantId,
        sucursal_id: sucursalId,
        fecha: dto.fecha,
        nombre: dto.nombre,
        tipo: dto.tipo ?? TipoInhabil.CIERRE,
        se_paga: dto.se_paga ?? true,
      },
      user,
    );
  }

  @Roles('superadmin')
  @Post('inhabiles/festivos-oficiales')
  cargarFestivos(@Body() dto: FestivosDto, @CurrentUser() user: JwtPayload) {
    return this.calendarioService.cargarFestivosOficiales(dto.tenant_id, dto.anio, user);
  }

  @Delete('inhabiles/:id')
  async eliminarInhabil(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    const dia = await this.calendarioService.obtenerInhabil(id);
    if (user.rol !== 'superadmin') {
      // El supervisor no puede quitar inhábiles de toda la empresa
      if (!dia.sucursal_id) throw new BadRequestException('Solo el administrador puede quitar días inhábiles de toda la empresa');
      assertSucursal(user, dia.tenant_id, dia.sucursal_id);
    }
    return this.calendarioService.eliminarInhabil(dia);
  }

  // ── Excepciones por empleado ──────────────────────────────

  @Get('excepciones')
  async listarExcepciones(@Query() q: RangoDto, @CurrentUser() user: JwtPayload) {
    if (!q.empleado_id) throw new BadRequestException('Indica el empleado_id');
    const empleado = await this.calendarioService.obtenerEmpleado(q.empleado_id);
    assertSucursal(user, empleado.tenant_id, empleado.sucursal_id);
    return this.calendarioService.listarExcepciones({ empleadoIds: [empleado.id], desde: q.desde, hasta: q.hasta });
  }

  @Post('excepciones')
  async crearExcepcion(@Body() dto: CrearExcepcionDto, @CurrentUser() user: JwtPayload) {
    const empleado = await this.calendarioService.obtenerEmpleado(dto.empleado_id);
    assertSucursal(user, empleado.tenant_id, empleado.sucursal_id);
    return this.calendarioService.crearExcepcion(empleado, dto, user);
  }

  @Delete('excepciones/:id')
  async eliminarExcepcion(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    const x = await this.calendarioService.obtenerExcepcion(id);
    const empleado = await this.calendarioService.obtenerEmpleado(x.empleado_id);
    assertSucursal(user, empleado.tenant_id, empleado.sucursal_id);
    return this.calendarioService.eliminarExcepcion(x);
  }

  // ── Historial de horarios de un empleado ──────────────────

  @Get('historial-horarios/:empleadoId')
  async historial(@Param('empleadoId') empleadoId: string, @CurrentUser() user: JwtPayload) {
    const empleado = await this.calendarioService.obtenerEmpleado(empleadoId);
    assertTenant(user, empleado.tenant_id);
    assertSucursal(user, empleado.tenant_id, empleado.sucursal_id);
    return this.calendarioService.historialHorarios(empleadoId);
  }
}

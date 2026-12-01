import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { IsBoolean } from 'class-validator';
import { HorariosService } from './horarios.service';

class EstadoHorarioDto {
  @IsBoolean({ message: 'activo debe ser true o false' })
  activo!: boolean;
}
import {
  AsignarHorarioDto,
  CreateHorarioDto,
  FiltroHorariosDto,
  UpdateHorarioDto,
} from './dto/horario.dto';
import { Contexto, CurrentUser, Roles } from '../auth/auth.decorators';
import type { JwtPayload } from '../auth/auth.types';
import { assertSucursal, filtroAlcance } from '../auth/tenant';
import { AlcanceService } from '../auth/alcance.service';
import { CalendarioService } from '../calendario/calendario.service';
import { PlanesService } from '../planes/planes.service';

/**
 * Horarios por sucursal, acotados al alcance del usuario (supervisor de su
 * sucursal o empresa, administrador de sus empresas, superadmin de todas).
 */
@Roles('superadmin', 'admin_empresa', 'admin_sucursal')
@Controller('horarios')
export class HorariosController {
  constructor(
    private readonly horariosService: HorariosService,
    private readonly calendarioService: CalendarioService,
    private readonly alcanceService: AlcanceService,
    private readonly planes: PlanesService,
  ) {}

  @Get()
  async listar(
    @Query() filtro: FiltroHorariosDto,
    @CurrentUser() user: JwtPayload,
    @Contexto() ctx: { tenant_id?: string; sucursal_id?: string },
  ) {
    const alcance = filtroAlcance(user, {
      tenant_id: filtro.tenant_id ?? ctx.tenant_id,
      sucursal_id: filtro.sucursal_id ?? ctx.sucursal_id,
    });
    await this.planes.exigirEnAlcance(user, alcance.tenant_id, alcance.sucursal_id, 'horarios');
    return this.horariosService.listar(alcance);
  }

  @Post()
  async crear(
    @Body() dto: CreateHorarioDto,
    @CurrentUser() user: JwtPayload,
    @Contexto() ctx: { tenant_id?: string; sucursal_id?: string },
  ) {
    // Sucursal indicada o la activa; si solo supervisa una, esa
    const sucursalId =
      user.rol === 'superadmin'
        ? dto.sucursal_id
        : (await this.alcanceService.destino(user, { tenant_id: ctx.tenant_id, sucursal_id: dto.sucursal_id ?? ctx.sucursal_id }))
            .sucursal_id;
    if (!sucursalId) {
      throw new BadRequestException('Indica la sucursal del horario');
    }
    const sucursal = await this.horariosService.obtenerSucursal(sucursalId);
    assertSucursal(user, sucursal.tenant_id, sucursal.id);
    await this.planes.exigirEnSucursal(user, sucursal.id, 'horarios');
    return this.horariosService.crear(dto, sucursal);
  }

  /** Asigna (o quita con horario_id: null) el horario de un empleado. */
  @Put('asignaciones/:empleadoId')
  async asignar(
    @Param('empleadoId') empleadoId: string,
    @Body() dto: AsignarHorarioDto,
    @CurrentUser() user: JwtPayload,
  ) {
    const empleado = await this.horariosService.obtenerEmpleado(empleadoId);
    assertSucursal(user, empleado.tenant_id, empleado.sucursal_id);
    await this.planes.exigirEnSucursal(user, empleado.sucursal_id, 'horarios');

    const horario = dto.horario_id
      ? await this.horariosService.obtener(dto.horario_id)
      : null;
    if (horario) {
      assertSucursal(user, horario.tenant_id, horario.sucursal_id);
      if (!horario.activo) throw new BadRequestException('El horario está inactivo; reactívalo para asignarlo');
      if (horario.sucursal_id !== empleado.sucursal_id) {
        throw new BadRequestException('El horario pertenece a otra sucursal que la del empleado');
      }
    }
    // Historial: aplica desde la fecha indicada sin alterar los días anteriores
    const d = new Date();
    const hoy = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return this.calendarioService.asignarHorario(empleado, horario, dto.desde ?? hoy, user);
  }

  @Patch(':id')
  async actualizar(
    @Param('id') id: string,
    @Body() dto: UpdateHorarioDto,
    @CurrentUser() user: JwtPayload,
  ) {
    const horario = await this.horariosService.obtener(id);
    assertSucursal(user, horario.tenant_id, horario.sucursal_id);
    await this.planes.exigirEnSucursal(user, horario.sucursal_id, 'horarios');
    return this.horariosService.actualizar(horario, dto);
  }

  /** Activa o inactiva el horario (nunca se borra). */
  @Patch(':id/estado')
  async cambiarEstado(
    @Param('id') id: string,
    @Body() dto: EstadoHorarioDto,
    @CurrentUser() user: JwtPayload,
  ) {
    const horario = await this.horariosService.obtener(id);
    assertSucursal(user, horario.tenant_id, horario.sucursal_id);
    await this.planes.exigirEnSucursal(user, horario.sucursal_id, 'horarios');
    return this.horariosService.cambiarEstado(horario, dto.activo);
  }

  /** Compatibilidad: DELETE ya no borra, inactiva. */
  @Delete(':id')
  async eliminar(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    const horario = await this.horariosService.obtener(id);
    assertSucursal(user, horario.tenant_id, horario.sucursal_id);
    return this.horariosService.cambiarEstado(horario, false);
  }
}

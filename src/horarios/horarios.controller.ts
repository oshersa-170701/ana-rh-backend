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
import { HorariosService } from './horarios.service';
import {
  AsignarHorarioDto,
  CreateHorarioDto,
  FiltroHorariosDto,
  UpdateHorarioDto,
} from './dto/horario.dto';
import { Contexto, CurrentUser, Roles } from '../auth/auth.decorators';
import type { JwtPayload } from '../auth/auth.types';
import { alcanceDe, assertSucursal, filtroAlcance } from '../auth/tenant';
import { CalendarioService } from '../calendario/calendario.service';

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
  ) {}

  @Get()
  listar(
    @Query() filtro: FiltroHorariosDto,
    @CurrentUser() user: JwtPayload,
    @Contexto() ctx: { tenant_id?: string; sucursal_id?: string },
  ) {
    return this.horariosService.listar(
      filtroAlcance(user, {
        tenant_id: filtro.tenant_id ?? ctx.tenant_id,
        sucursal_id: filtro.sucursal_id ?? ctx.sucursal_id,
      }),
    );
  }

  @Post()
  async crear(
    @Body() dto: CreateHorarioDto,
    @CurrentUser() user: JwtPayload,
    @Contexto() ctx: { tenant_id?: string; sucursal_id?: string },
  ) {
    // El supervisor de sucursal siempre usa la suya; los demás la indican o usan la activa
    const sucursalId = alcanceDe(user).sucursal_id ?? dto.sucursal_id ?? ctx.sucursal_id;
    if (!sucursalId) {
      throw new BadRequestException('Indica la sucursal del horario');
    }
    const sucursal = await this.horariosService.obtenerSucursal(sucursalId);
    assertSucursal(user, sucursal.tenant_id, sucursal.id);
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

    const horario = dto.horario_id
      ? await this.horariosService.obtener(dto.horario_id)
      : null;
    if (horario) {
      assertSucursal(user, horario.tenant_id, horario.sucursal_id);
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
    return this.horariosService.actualizar(horario, dto);
  }

  @Delete(':id')
  async eliminar(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    const horario = await this.horariosService.obtener(id);
    assertSucursal(user, horario.tenant_id, horario.sucursal_id);
    return this.horariosService.eliminar(horario);
  }
}

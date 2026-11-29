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
import { CurrentUser, Roles } from '../auth/auth.decorators';
import type { JwtPayload } from '../auth/auth.types';
import { assertSucursal } from '../auth/tenant';
import { CalendarioService } from '../calendario/calendario.service';

/**
 * Horarios por sucursal. El supervisor solo ve, crea y asigna horarios de su
 * propia empresa y sucursal; el superadmin opera sobre cualquiera.
 */
@Roles('superadmin', 'admin_sucursal')
@Controller('horarios')
export class HorariosController {
  constructor(
    private readonly horariosService: HorariosService,
    private readonly calendarioService: CalendarioService,
  ) {}

  @Get()
  listar(@Query() filtro: FiltroHorariosDto, @CurrentUser() user: JwtPayload) {
    if (user.rol !== 'superadmin') {
      return this.horariosService.listar({
        tenant_id: user.tenant_id ?? '__sin_tenant__',
        sucursal_id: user.sucursal_id ?? '__sin_sucursal__',
      });
    }
    return this.horariosService.listar({
      ...(filtro.tenant_id && { tenant_id: filtro.tenant_id }),
      ...(filtro.sucursal_id && { sucursal_id: filtro.sucursal_id }),
    });
  }

  @Post()
  async crear(@Body() dto: CreateHorarioDto, @CurrentUser() user: JwtPayload) {
    const sucursalId = user.rol === 'superadmin' ? dto.sucursal_id : user.sucursal_id;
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

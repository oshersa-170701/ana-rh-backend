import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
} from '@nestjs/common';
import { IncidenciasService } from './incidencias.service';
import { CreateIncidenciaDto } from './dto/create-incidencia.dto';
import { UpdateIncidenciaDto } from './dto/update-incidencia.dto';
import { CurrentUser, Roles } from '../auth/auth.decorators';
import type { JwtPayload } from '../auth/auth.types';
import { assertSucursal } from '../auth/tenant';

@Roles('superadmin')
@Controller('incidencias')
export class IncidenciasController {
  constructor(private readonly incidenciasService: IncidenciasService) {}

  /** Solo el supervisor registra incidencias; él queda como aprobador. */
  @Roles('admin_sucursal')
  @Post()
  async create(
    @Body() createIncidenciaDto: CreateIncidenciaDto,
    @CurrentUser() user: JwtPayload,
  ) {
    const empleado = await this.incidenciasService.obtenerEmpleado(
      createIncidenciaDto.empleado_id,
    );
    assertSucursal(user, empleado.tenant_id, empleado.sucursal_id);

    return this.incidenciasService.create({
      ...createIncidenciaDto,
      tenant_id: empleado.tenant_id!,
      aprobado_por: user.sub, // nunca se confía en el aprobador enviado por el cliente
    });
  }

  @Get()
  findAll() {
    return this.incidenciasService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.incidenciasService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateIncidenciaDto: UpdateIncidenciaDto,
  ) {
    return this.incidenciasService.update(id, updateIncidenciaDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.incidenciasService.remove(id);
  }

  @Roles('superadmin', 'admin_sucursal')
  @Get('sucursal/:tenantId/:sucursalId')
  findBySucursal(
    @Param('tenantId') tenantId: string,
    @Param('sucursalId') sucursalId: string,
    @CurrentUser() user: JwtPayload,
  ) {
    assertSucursal(user, tenantId, sucursalId);
    return this.incidenciasService.findBySucursal(tenantId, sucursalId);
  }
}

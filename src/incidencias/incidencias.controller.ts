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
import { PlanesService } from '../planes/planes.service';

@Roles('superadmin')
@Controller('incidencias')
export class IncidenciasController {
  constructor(
    private readonly incidenciasService: IncidenciasService,
    private readonly planes: PlanesService,
  ) {}

  /** El supervisor o el administrador registran incidencias y quedan como aprobadores. */
  @Roles('admin_empresa', 'admin_sucursal')
  @Post()
  async create(
    @Body() createIncidenciaDto: CreateIncidenciaDto,
    @CurrentUser() user: JwtPayload,
  ) {
    const empleado = await this.incidenciasService.obtenerEmpleado(
      createIncidenciaDto.empleado_id,
    );
    assertSucursal(user, empleado.tenant_id, empleado.sucursal_id);
    await this.planes.exigirEnSucursal(user, empleado.sucursal_id, 'incidencias');

    return this.incidenciasService.create({
      ...createIncidenciaDto,
      tenant_id: empleado.tenant_id!,
      // Nunca se confía en el aprobador enviado por el cliente
      aprobado_por: user.sub, // supervisor o administrador (ambos son empleados)
      aprobado_por_usuario: null,
    } as any);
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

  @Roles('superadmin', 'admin_empresa', 'admin_sucursal')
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

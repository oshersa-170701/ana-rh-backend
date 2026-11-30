import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { IsBoolean } from 'class-validator';
import { SucursalesService } from './sucursales.service';
import { CreateSucursaleDto } from './dto/create-sucursale.dto';
import { UpdateSucursaleDto } from './dto/update-sucursale.dto';
import { CurrentUser, Roles } from '../auth/auth.decorators';
import type { JwtPayload } from '../auth/auth.types';
import { assertTenant } from '../auth/tenant';

class EstadoSucursalDto {
  @IsBoolean({ message: 'activo debe ser true o false' })
  activo!: boolean;
}

@Roles('superadmin')
@Controller('sucursales')
export class SucursalesController {
  constructor(private readonly sucursalesService: SucursalesService) {}

  @Post()
  create(@Body() createSucursaleDto: CreateSucursaleDto) {
    return this.sucursalesService.create(createSucursaleDto);
  }

  @Get()
  findAll() {
    return this.sucursalesService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.sucursalesService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateSucursaleDto: UpdateSucursaleDto,
  ) {
    return this.sucursalesService.update(id, updateSucursaleDto);
  }

  /** Activa o inactiva la sucursal (nunca se borra). */
  @Patch(':id/estado')
  cambiarEstado(@Param('id') id: string, @Body() dto: EstadoSucursalDto) {
    return this.sucursalesService.cambiarEstado(id, dto.activo);
  }

  /** Compatibilidad: DELETE ya no borra, inactiva. */
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.sucursalesService.cambiarEstado(id, false);
  }

  /** Administrador y supervisor listan las sucursales de sus empresas. */
  @Roles('superadmin', 'admin_empresa', 'admin_sucursal')
  @Get('tenant/:tenantId')
  findByTenant(
    @Param('tenantId') tenantId: string,
    @CurrentUser() user: JwtPayload,
  ) {
    assertTenant(user, tenantId);
    return this.sucursalesService.findByTenant(tenantId);
  }
}

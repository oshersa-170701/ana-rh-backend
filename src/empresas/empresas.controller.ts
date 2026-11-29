import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
} from '@nestjs/common';
import { EmpresasService } from './empresas.service';
import { CreateEmpresaDto } from './dto/create-empresa.dto';
import { UpdateEmpresaDto } from './dto/update-empresa.dto';
import { CurrentUser, Roles } from '../auth/auth.decorators';
import type { JwtPayload } from '../auth/auth.types';
import { assertTenant } from '../auth/tenant';

@Roles('superadmin')
@Controller('empresas')
export class EmpresasController {
  constructor(private readonly empresasService: EmpresasService) {}

  @Post()
  create(@Body() createEmpresaDto: CreateEmpresaDto) {
    return this.empresasService.create(createEmpresaDto);
  }

  /** El administrador y el supervisor solo ven sus empresas. */
  @Roles('superadmin', 'admin_empresa', 'admin_sucursal')
  @Get()
  async findAll(@CurrentUser() user: JwtPayload) {
    const empresas = await this.empresasService.findAll();
    if (user.rol === 'superadmin') return empresas;
    const propias = user.rol === 'admin_empresa' ? user.tenants ?? [] : [user.tenant_id];
    return empresas.filter((e) => propias.includes(e.id));
  }

  @Roles('superadmin', 'admin_empresa', 'admin_sucursal')
  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    assertTenant(user, id);
    return this.empresasService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateEmpresaDto: UpdateEmpresaDto) {
    return this.empresasService.update(id, updateEmpresaDto); // ¡Sin el signo +!
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.empresasService.remove(id); // ¡Sin el signo +!
  }
}

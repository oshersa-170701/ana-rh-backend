import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  BadRequestException,
} from '@nestjs/common';
import { NominasService } from './nominas.service';
import { CreateNominaDto } from './dto/create-nomina.dto';
import { UpdateNominaDto } from './dto/update-nomina.dto';
import { EstatusNomina } from './entities/nomina.entity';
import { CurrentUser, Roles } from '../auth/auth.decorators';
import type { JwtPayload } from '../auth/auth.types';
import { assertTenant } from '../auth/tenant';

@Roles('superadmin', 'admin_empresa', 'admin_sucursal')
@Controller('nominas')
export class NominasController {
  constructor(private readonly nominasService: NominasService) {}

  @Post()
  create(@Body() createNominaDto: CreateNominaDto, @CurrentUser() user: JwtPayload) {
    assertTenant(user, createNominaDto.tenant_id);
    return this.nominasService.create(createNominaDto);
  }

  @Get()
  findAll(@Query('tenant_id') tenantId: string, @CurrentUser() user: JwtPayload) {
    if (!tenantId) {
      throw new BadRequestException(
        'El parámetro tenant_id es estrictamente obligatorio para consultar las nóminas.',
      );
    }
    assertTenant(user, tenantId);
    return this.nominasService.findByTenant(tenantId);
  }

  @Get(':id')
  async findOne(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    const nomina = await this.nominasService.findOne(id);
    assertTenant(user, nomina.tenant_id);
    return nomina;
  }

  /** Edición directa: solo superadmin, nunca cambia estatus ni toca nóminas pagadas. */
  @Roles('superadmin')
  @Patch(':id')
  async update(@Param('id') id: string, @Body() updateNominaDto: UpdateNominaDto) {
    const nomina = await this.nominasService.findOne(id);
    if (nomina.estatus === EstatusNomina.PAGADA) {
      throw new BadRequestException('Una nómina PAGADA no se puede modificar.');
    }
    const { estatus, ...cambios } = updateNominaDto;
    return this.nominasService.update(id, cambios);
  }

  @Roles('superadmin')
  @Delete(':id')
  async remove(@Param('id') id: string) {
    const nomina = await this.nominasService.findOne(id);
    if (nomina.estatus === EstatusNomina.PAGADA) {
      throw new BadRequestException('Una nómina PAGADA no se puede eliminar.');
    }
    return this.nominasService.remove(id);
  }

  /** Recalcula una nómina en BORRADOR con las asistencias actuales (tras correcciones). */
  @Post(':id/recalcular')
  async recalcular(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    const nomina = await this.nominasService.findOne(id);
    assertTenant(user, nomina.tenant_id);
    return this.nominasService.recalcular(id);
  }

  @Patch(':id/estatus')
  async actualizarEstatus(
    @Param('id') id: string,
    @Body('estatus') estatus: EstatusNomina,
    @CurrentUser() user: JwtPayload,
  ) {
    if (!Object.values(EstatusNomina).includes(estatus)) {
      throw new BadRequestException('Estatus de nómina inválido');
    }
    const nomina = await this.nominasService.findOne(id);
    assertTenant(user, nomina.tenant_id);
    return this.nominasService.actualizarEstatus(id, estatus);
  }
}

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
  Res,
} from '@nestjs/common';
import { NominasService } from './nominas.service';
import { CreateNominaDto } from './dto/create-nomina.dto';
import { UpdateNominaDto } from './dto/update-nomina.dto';
import { EstatusNomina } from './entities/nomina.entity';
import { CurrentUser, Roles } from '../auth/auth.decorators';
import type { JwtPayload } from '../auth/auth.types';
import { assertTenant } from '../auth/tenant';
import { csvPrenomina } from '../asistencias/exportaciones.service';
import { PlanesService } from '../auth/planes.service';
import type { Response } from 'express';

@Roles('superadmin', 'admin_empresa', 'admin_sucursal')
@Controller('nominas')
export class NominasController {
  constructor(
    private readonly nominasService: NominasService,
    private readonly planes: PlanesService,
  ) {}

  @Post()
  async create(@Body() createNominaDto: CreateNominaDto, @CurrentUser() user: JwtPayload) {
    assertTenant(user, createNominaDto.tenant_id);
    await this.planes.exigirFuncion(createNominaDto.tenant_id, 'nomina');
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

  /** Prenómina en CSV (se abre en Excel). */
  @Get(':id/exportar')
  async exportar(
    @Param('id') id: string,
    @CurrentUser() user: JwtPayload,
    @Res({ passthrough: true }) res: Response,
  ) {
    const nomina = await this.nominasService.findOne(id);
    assertTenant(user, nomina.tenant_id);
    const archivo = csvPrenomina(nomina);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${archivo.nombre}"`);
    res.setHeader('Cache-Control', 'no-store');
    return archivo.contenido;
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
    await this.planes.exigirFuncion(nomina.tenant_id, 'nomina');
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

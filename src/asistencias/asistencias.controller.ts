import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
} from '@nestjs/common';
import { ResumenAsistenciasQueryDto } from './dto/resumen-asistencias.dto';
import { AsistenciasService } from './asistencias.service';
import { CreateAsistenciaDto } from './dto/create-asistencia.dto';
import { UpdateAsistenciaDto } from './dto/update-asistencia.dto';
import { CheckAsistenciaDto } from './dto/check-asistencia.dto';
import { KioscoAsistenciaDto } from './dto/kiosco-asistencia.dto';
import { CurrentUser, Public, Roles } from '../auth/auth.decorators';
import type { JwtPayload } from '../auth/auth.types';
import { assertSucursal } from '../auth/tenant';

@Roles('superadmin')
@Controller('asistencias')
export class AsistenciasController {
  constructor(private readonly asistenciasService: AsistenciasService) {}

  /** Kiosco de checado facial: público, fecha/hora las fija el servidor. */
  @Public()
  @Post('kiosco')
  registrarKiosco(@Body() dto: KioscoAsistenciaDto) {
    return this.asistenciasService.registrarDesdeKiosco(dto);
  }

  /**
   * Resumen diario por empleado. Debe declararse antes de GET ':id'.
   * El supervisor queda limitado a su empresa y sucursal sin importar lo que envíe.
   */
  @Roles('superadmin', 'admin_sucursal')
  @Get('resumen')
  resumen(
    @Query() filtros: ResumenAsistenciasQueryDto,
    @CurrentUser() user: JwtPayload,
  ) {
    if (user.rol !== 'superadmin') {
      filtros.tenant_id = user.tenant_id ?? '00000000-0000-4000-8000-000000000000';
      filtros.sucursal_id = user.sucursal_id ?? '00000000-0000-4000-8000-000000000000';
    }
    return this.asistenciasService.resumenDiario(filtros);
  }

  /** Captura manual (con fecha/hora arbitrarias): solo superadmin. */
  @Post()
  create(@Body() createAsistenciaDto: CreateAsistenciaDto) {
    return this.asistenciasService.create(createAsistenciaDto);
  }

  @Get()
  findAll() {
    return this.asistenciasService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.asistenciasService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateAsistenciaDto: UpdateAsistenciaDto,
  ) {
    return this.asistenciasService.update(id, updateAsistenciaDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.asistenciasService.remove(id);
  }

  @Post('checar-ia')
  registrarChecadaIA(@Body() checkAsistenciaDto: CheckAsistenciaDto) {
    return this.asistenciasService.registrarChecadaAutomatica(
      checkAsistenciaDto,
    );
  }

  @Roles('superadmin', 'admin_sucursal')
  @Get('sucursal/:tenantId/:sucursalId')
  findBySucursal(
    @Param('tenantId') tenantId: string,
    @Param('sucursalId') sucursalId: string,
    @CurrentUser() user: JwtPayload,
  ) {
    assertSucursal(user, tenantId, sucursalId);
    return this.asistenciasService.findBySucursal(tenantId, sucursalId);
  }
}

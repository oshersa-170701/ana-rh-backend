import { Throttle } from '@nestjs/throttler';
import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  Res,
  BadRequestException,
  UseGuards,
} from '@nestjs/common';
import { ResumenAsistenciasQueryDto } from './dto/resumen-asistencias.dto';
import { CrearCorreccionDto, EditarCorreccionDto, EliminarCorreccionDto } from './dto/correccion.dto';
import { CorreccionesService } from './correcciones.service';
import { KioscoActual, KioscoGuard } from '../kioscos/kiosco.guard';
import { Kiosco } from '../kioscos/entities/kiosco.entity';
import { AsistenciasService } from './asistencias.service';
import { ArchivoCsv, ExportacionesService } from './exportaciones.service';
import type { Response } from 'express';
import { CreateAsistenciaDto } from './dto/create-asistencia.dto';
import { UpdateAsistenciaDto } from './dto/update-asistencia.dto';
import { CheckAsistenciaDto } from './dto/check-asistencia.dto';
import { KioscoAsistenciaDto, SincronizarKioscoDto } from './dto/kiosco-asistencia.dto';
import { DecisionHorasExtraDto } from './dto/horas-extra.dto';
import { PlanesService } from '../planes/planes.service';
import { Contexto, CurrentUser, Public, Roles } from '../auth/auth.decorators';
import type { JwtPayload } from '../auth/auth.types';
import { assertSucursal, filtroAlcance } from '../auth/tenant';

@Roles('superadmin')
@Controller('asistencias')
export class AsistenciasController {
  constructor(
    private readonly asistenciasService: AsistenciasService,
    private readonly correccionesService: CorreccionesService,
    private readonly exportaciones: ExportacionesService,
    private readonly planes: PlanesService,
  ) {}

  /** Filtros del usuario acotados a su alcance (igual que el resumen). */
  private acotar(filtros: ResumenAsistenciasQueryDto, user: JwtPayload, ctx: { tenant_id?: string; sucursal_id?: string }) {
    const alcance = filtroAlcance(user, {
      tenant_id: filtros.tenant_id ?? ctx.tenant_id,
      sucursal_id: filtros.sucursal_id ?? ctx.sucursal_id,
    });
    return { ...filtros, tenant_id: alcance.tenant_id, sucursal_id: alcance.sucursal_id };
  }

  private enviarCsv(res: Response, archivo: ArchivoCsv) {
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${archivo.nombre}"`);
    res.setHeader('Cache-Control', 'no-store');
    return archivo.contenido;
  }

  /** Aprueba o rechaza las horas extra detectadas de un día (solo las aprobadas se pagan). */
  @Roles('superadmin', 'admin_empresa', 'admin_sucursal')
  @Post('horas-extra')
  async decidirHorasExtra(@Body() dto: DecisionHorasExtraDto, @CurrentUser() user: JwtPayload) {
    const empleado = await this.asistenciasService.obtenerEmpleado(dto.empleado_id);
    assertSucursal(user, empleado.tenant_id, empleado.sucursal_id);
    await this.planes.exigirEnSucursal(user, empleado.sucursal_id, 'horasExtra');
    return this.asistenciasService.decidirHorasExtra(dto, empleado, user);
  }

  /** Archivo de eventos (CSV): una fila por checada. */
  @Roles('superadmin', 'admin_empresa', 'admin_sucursal')
  @Get('exportar/checadas')
  async exportarChecadas(
    @Query() filtros: ResumenAsistenciasQueryDto,
    @CurrentUser() user: JwtPayload,
    @Contexto() ctx: { tenant_id?: string; sucursal_id?: string },
    @Res({ passthrough: true }) res: Response,
  ) {
    const acotado = this.acotar(filtros, user, ctx);
    await this.planes.exigirEnAlcance(user, acotado.tenant_id, acotado.sucursal_id, 'exportacion');
    return this.enviarCsv(res, await this.exportaciones.checadas(acotado));
  }

  /** Resumen diario (CSV): una fila por colaborador y día. */
  @Roles('superadmin', 'admin_empresa', 'admin_sucursal')
  @Get('exportar/resumen')
  async exportarResumen(
    @Query() filtros: ResumenAsistenciasQueryDto,
    @CurrentUser() user: JwtPayload,
    @Contexto() ctx: { tenant_id?: string; sucursal_id?: string },
    @Res({ passthrough: true }) res: Response,
  ) {
    const acotado = this.acotar(filtros, user, ctx);
    await this.planes.exigirEnAlcance(user, acotado.tenant_id, acotado.sucursal_id, 'exportacion');
    return this.enviarCsv(res, await this.exportaciones.resumen(acotado));
  }

  /** Kiosco de checado facial: público, fecha/hora las fija el servidor. */
  @Public()
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  @UseGuards(KioscoGuard)
  @Post('kiosco')
  registrarKiosco(@Body() dto: KioscoAsistenciaDto, @KioscoActual() kiosco: Kiosco) {
    return this.asistenciasService.registrarDesdeKiosco(dto, kiosco);
  }

  /** Padrón de la sucursal para que la tableta reconozca sin internet. */
  @Public()
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @UseGuards(KioscoGuard)
  @Get('kiosco/padron')
  async padronKiosco(@KioscoActual() kiosco: Kiosco) {
    // Sin la función en el plan, la tableta no guarda rostros: solo checa en línea.
    // Sincronizar sigue abierto para no perder checadas ya capturadas.
    if (!(await this.planes.permisosDeSucursal(kiosco.sucursal_id)).kioscoSinConexion) {
      return { generado_en: new Date().toISOString(), fecha: null, empleados: [], sin_conexion_permitido: false };
    }
    return { ...(await this.asistenciasService.padronKiosco(kiosco)), sin_conexion_permitido: true };
  }

  /** Checadas capturadas sin internet; idempotente por id_cliente. */
  @Public()
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @UseGuards(KioscoGuard)
  @Post('kiosco/sincronizar')
  sincronizarKiosco(@Body() dto: SincronizarKioscoDto, @KioscoActual() kiosco: Kiosco) {
    return this.asistenciasService.sincronizarKiosco(dto.registros, kiosco);
  }

  /**
   * Resumen diario por empleado. Debe declararse antes de GET ':id'.
   * Siempre se acota al alcance del usuario, sin importar lo que envíe.
   */
  @Roles('superadmin', 'admin_empresa', 'admin_sucursal')
  @Get('resumen')
  async resumen(
    @Query() filtros: ResumenAsistenciasQueryDto,
    @CurrentUser() user: JwtPayload,
    @Contexto() ctx: { tenant_id?: string; sucursal_id?: string },
  ) {
    const alcance = filtroAlcance(user, {
      tenant_id: filtros.tenant_id ?? ctx.tenant_id,
      sucursal_id: filtros.sucursal_id ?? ctx.sucursal_id,
    });
    filtros.tenant_id = alcance.tenant_id;
    filtros.sucursal_id = alcance.sucursal_id;
    await this.planes.exigirEnAlcance(user, alcance.tenant_id, alcance.sucursal_id, 'asistencias');
    return this.asistenciasService.resumenDiario(filtros);
  }

  // ── Correcciones auditadas (supervisor de la sucursal o superadmin) ──

  /** Bitácora de correcciones de un empleado en un rango de fechas. */
  @Roles('superadmin', 'admin_empresa', 'admin_sucursal')
  @Get('correcciones')
  async historialCorrecciones(
    @Query() filtros: ResumenAsistenciasQueryDto,
    @CurrentUser() user: JwtPayload,
  ) {
    if (!filtros.empleado_id) {
      throw new BadRequestException('Indica el empleado_id');
    }
    const empleado = await this.correccionesService.obtenerEmpleado(filtros.empleado_id);
    assertSucursal(user, empleado.tenant_id, empleado.sucursal_id);
    return this.correccionesService.historial(empleado.id, filtros.desde, filtros.hasta);
  }

  /** Agrega una checada faltante. */
  @Roles('superadmin', 'admin_empresa', 'admin_sucursal')
  @Post('correcciones')
  async crearCorreccion(@Body() dto: CrearCorreccionDto, @CurrentUser() user: JwtPayload) {
    const empleado = await this.correccionesService.obtenerEmpleado(dto.empleado_id);
    assertSucursal(user, empleado.tenant_id, empleado.sucursal_id);
    return this.correccionesService.crear(dto, empleado, user);
  }

  /** Cambia la hora de una checada existente. */
  @Roles('superadmin', 'admin_empresa', 'admin_sucursal')
  @Patch('correcciones/:asistenciaId')
  async editarCorreccion(
    @Param('asistenciaId') asistenciaId: string,
    @Body() dto: EditarCorreccionDto,
    @CurrentUser() user: JwtPayload,
  ) {
    const asistencia = await this.correccionesService.obtenerAsistencia(asistenciaId);
    assertSucursal(user, asistencia.empleado.tenant_id, asistencia.empleado.sucursal_id);
    return this.correccionesService.editar(asistencia, dto, user);
  }

  /** Elimina una checada registrada por error. */
  @Roles('superadmin', 'admin_empresa', 'admin_sucursal')
  @Delete('correcciones/:asistenciaId')
  async eliminarCorreccion(
    @Param('asistenciaId') asistenciaId: string,
    @Body() dto: EliminarCorreccionDto,
    @CurrentUser() user: JwtPayload,
  ) {
    const asistencia = await this.correccionesService.obtenerAsistencia(asistenciaId);
    assertSucursal(user, asistencia.empleado.tenant_id, asistencia.empleado.sucursal_id);
    return this.correccionesService.eliminar(asistencia, dto, user);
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

  @Roles('superadmin', 'admin_empresa', 'admin_sucursal')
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

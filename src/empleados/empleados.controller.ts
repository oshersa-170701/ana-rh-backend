import { Throttle } from '@nestjs/throttler';
import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseInterceptors,
  UploadedFile,
  UseGuards,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { EmpleadosService } from './empleados.service';
import { AsistenciasService } from '../asistencias/asistencias.service';
import { KioscoActual, KioscoGuard } from '../kioscos/kiosco.guard';
import { Kiosco } from '../kioscos/entities/kiosco.entity';
import { CurrentUser, Public, Roles } from '../auth/auth.decorators';
import type { JwtPayload } from '../auth/auth.types';
import { assertSucursal } from '../auth/tenant';

/** Campos que un cliente puede enviar al crear/editar un empleado. */
const CAMPOS_EDITABLES = [
  'nombre_completo',
  'curp',
  'nss',
  'salario_diario',
  'puesto',
  'face_embedding',
  'estatus',
  'tenant_id',
  'sucursal_id',
  'user',
  'password_hash',
] as const;

/** Campos que solo el superadmin puede asignar (empresa, sucursal y accesos). */
const CAMPOS_SOLO_SUPERADMIN = ['tenant_id', 'sucursal_id', 'user', 'password_hash'];

const LIMITE_FOTO = { limits: { fileSize: 5 * 1024 * 1024, files: 1 } };

function filtrarCampos(body: any, user: JwtPayload) {
  const limpio: Record<string, unknown> = {};
  for (const campo of CAMPOS_EDITABLES) {
    if (body?.[campo] !== undefined) limpio[campo] = body[campo];
  }
  if (user.rol !== 'superadmin') {
    for (const campo of CAMPOS_SOLO_SUPERADMIN) delete limpio[campo];
  }
  return limpio;
}

@Roles('superadmin', 'admin_sucursal')
@Controller('empleados')
export class EmpleadosController {
  constructor(
    private readonly empleadosService: EmpleadosService,
    private readonly asistenciasService: AsistenciasService,
  ) {}

  @Post()
  @UseInterceptors(FileInterceptor('foto', LIMITE_FOTO))
  async create(
    @Body() body: any,
    @UploadedFile() foto: Express.Multer.File,
    @CurrentUser() user: JwtPayload,
  ) {
    const datos = filtrarCampos(body, user);
    if (user.rol !== 'superadmin') {
      // El supervisor solo da de alta personal en su propia sucursal
      datos.tenant_id = user.tenant_id;
      datos.sucursal_id = user.sucursal_id;
    }
    return this.empleadosService.create(datos, foto);
  }

  @Get()
  findAll(@CurrentUser() user: JwtPayload) {
    if (user.rol === 'superadmin') return this.empleadosService.findAll();
    return this.empleadosService.findAll({
      tenant_id: user.tenant_id ?? '__sin_tenant__',
      sucursal_id: user.sucursal_id ?? '__sin_sucursal__',
    });
  }

  @Get(':id')
  async findOne(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    const empleado = await this.empleadosService.findOne(id);
    assertSucursal(user, empleado.tenant_id, empleado.sucursal_id);
    return empleado;
  }

  @Patch(':id')
  @UseInterceptors(FileInterceptor('foto', LIMITE_FOTO))
  async update(
    @Param('id') id: string,
    @Body() body: any,
    @CurrentUser() user: JwtPayload,
    @UploadedFile() foto?: Express.Multer.File,
  ) {
    const actual = await this.empleadosService.findOne(id);
    assertSucursal(user, actual.tenant_id, actual.sucursal_id);

    const datos: Record<string, unknown> = filtrarCampos(body, user);
    if (foto) datos.nuevaFotoArchivo = foto;
    return this.empleadosService.update(id, datos);
  }

  @Delete(':id')
  async remove(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    const actual = await this.empleadosService.findOne(id);
    assertSucursal(user, actual.tenant_id, actual.sucursal_id);
    return this.empleadosService.remove(id);
  }

  /**
   * Kiosco de checado: no requiere sesión. Devuelve al empleado reconocido
   * junto con su estado del día (horario, registros y botones habilitados).
   */
  @Public()
  @Throttle({ default: { limit: 120, ttl: 60_000 } }) // el kiosco consulta seguido
  @UseGuards(KioscoGuard)
  @Post('reconocer')
  async reconocer(@Body() body: { descriptor: number[] }, @KioscoActual() kiosco: Kiosco) {
    // Solo se compara contra el personal activo de la sucursal del kiosco
    const empleado = await this.empleadosService.reconocerRostro(body?.descriptor, kiosco.sucursal_id);
    // 200 con reconocido:false en vez de 404: el kiosco consulta seguido y un
    // rostro desconocido es un resultado normal, no un error.
    if (!empleado) return { reconocido: false };
    const estado = await this.asistenciasService.estadoKiosco(empleado.id);
    return { reconocido: true, ...empleado, ...estado };
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } }) // máx. 10 intentos/min por IP
  @Post('login')
  login(@Body() body: { user: string; password_hash: string }) {
    return this.empleadosService.loginEmpleado(body?.user, body?.password_hash);
  }
}

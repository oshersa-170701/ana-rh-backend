import { Throttle } from '@nestjs/throttler';
import {
  Controller,
  Get,
  Post,
  Put,
  Query,
  Body,
  Patch,
  Param,
  Delete,
  UseInterceptors,
  UploadedFile,
  UseGuards,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsInt, Max, Min, IsUUID, ValidateNested, IsBoolean, IsIn, IsNotEmpty, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { EmpleadosService } from './empleados.service';
import { AsistenciasService } from '../asistencias/asistencias.service';
import { KioscoActual, KioscoGuard } from '../kioscos/kiosco.guard';
import { Kiosco } from '../kioscos/entities/kiosco.entity';
import { Contexto, CurrentUser, Public, Roles } from '../auth/auth.decorators';
import type { JwtPayload } from '../auth/auth.types';
import { assertSucursal, filtroAlcance } from '../auth/tenant';
import { AlcanceService } from '../auth/alcance.service';
import { PlanesService } from '../planes/planes.service';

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

/**
 * Accesos (usuario y contraseña): el superadmin puede mandarlos en el alta o
 * edición; el administrador usa PUT /empleados/:id/acceso.
 */
const CAMPOS_ACCESO = ['user', 'password_hash'];

const LIMITE_FOTO = { limits: { fileSize: 5 * 1024 * 1024, files: 1 } };

type Ctx = { tenant_id?: string; sucursal_id?: string };

function filtrarCampos(body: any, user: JwtPayload) {
  const limpio: Record<string, unknown> = {};
  for (const campo of CAMPOS_EDITABLES) {
    if (body?.[campo] !== undefined) limpio[campo] = body[campo];
  }
  if (user.rol !== 'superadmin') {
    for (const campo of CAMPOS_ACCESO) delete limpio[campo];
  }
  return limpio;
}

/** Vacíos de FormData ('', 'null', 'undefined') cuentan como "no enviado". */
function valor(v: unknown): string | undefined {
  if (typeof v !== 'string') return undefined;
  const t = v.trim();
  return t && t !== 'null' && t !== 'undefined' ? t : undefined;
}

class EstadoDto {
  @IsBoolean({ message: 'activo debe ser true o false' })
  activo!: boolean;
}

class AlcanceDto {
  @IsUUID('all', { message: 'Empresa inválida' })
  tenant_id!: string;

  @IsOptional()
  @IsUUID('all', { message: 'Sucursal inválida' })
  sucursal_id?: string | null;
}

class AccesoSupervisorDto {
  /** SUPERVISOR (por defecto) o ADMINISTRADOR (solo superadmin). */
  @IsOptional()
  @IsIn(['SUPERVISOR', 'ADMINISTRADOR'], { message: 'El tipo debe ser SUPERVISOR o ADMINISTRADOR' })
  tipo?: 'SUPERVISOR' | 'ADMINISTRADOR';

  /** Supervisor: administradores a cargo (solo superadmin los elige). */
  @IsOptional()
  @IsArray()
  @IsUUID('all', { each: true, message: 'Administrador inválido' })
  jefes?: string[];

  @IsString()
  @IsNotEmpty({ message: 'El usuario es obligatorio' })
  @MaxLength(100)
  @Matches(/^[a-zA-Z0-9._@-]+$/, { message: 'El usuario solo admite letras, números y . _ @ -' })
  user!: string;

  /** Obligatoria la primera vez; después solo si se quiere cambiar. */
  @IsOptional()
  @IsString()
  @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres' })
  @MaxLength(72)
  password?: string;

  /** Empresas y/o sucursales que supervisa (sucursal_id null = toda la empresa). */
  @IsArray()
  @ArrayMinSize(1, { message: 'Elige al menos una empresa o sucursal a supervisar' })
  @ValidateNested({ each: true })
  @Type(() => AlcanceDto)
  alcances!: AlcanceDto[];
}

@Roles('superadmin', 'admin_empresa', 'admin_sucursal')
@Controller('empleados')
export class EmpleadosController {
  constructor(
    private readonly empleadosService: EmpleadosService,
    private readonly asistenciasService: AsistenciasService,
    private readonly alcanceService: AlcanceService,
    private readonly planes: PlanesService,
  ) {}

  @Post()
  @UseInterceptors(FileInterceptor('foto', LIMITE_FOTO))
  async create(
    @Body() body: any,
    @UploadedFile() foto: Express.Multer.File,
    @CurrentUser() user: JwtPayload,
    @Contexto() ctx: Ctx,
  ) {
    const datos = filtrarCampos(body, user);
    if (user.rol !== 'superadmin') {
      // Empresa y sucursal dentro del alcance (el supervisor de sucursal siempre usa la suya)
      const destino = await this.alcanceService.destino(user, {
        tenant_id: valor(datos.tenant_id) ?? ctx.tenant_id,
        sucursal_id: valor(datos.sucursal_id) ?? ctx.sucursal_id,
      });
      datos.tenant_id = destino.tenant_id;
      datos.sucursal_id = destino.sucursal_id;
      await this.planes.exigirEnSucursal(user, destino.sucursal_id, 'personal');
    }
    // Tope de colaboradores activos de la sucursal según el plan
    if (datos.estatus === undefined || String(datos.estatus) === 'true' || String(datos.estatus) === '1') {
      await this.planes.validarCupo(valor(datos.tenant_id), valor(datos.sucursal_id));
    }
    const creado: any = await this.empleadosService.create(datos, foto);
    // Alta con usuario (formulario del superadmin): supervisor de su sucursal por defecto
    if (creado?.id && datos.user) await this.empleadosService.accesoInicial(creado.id, user);
    return creado;
  }

  @Get()
  findAll(@CurrentUser() user: JwtPayload, @Contexto() ctx: Ctx) {
    if (user.rol === 'superadmin') return this.empleadosService.findAll();
    return this.empleadosService.findAll(filtroAlcance(user, ctx));
  }

  /**
   * Empleados con acceso (supervisores y administradores) de las empresas del
   * usuario (superadmin: todas). ?tipo=SUPERVISOR|ADMINISTRADOR filtra.
   */
  @Roles('superadmin', 'admin_empresa')
  @Get('supervisores')
  supervisores(@CurrentUser() user: JwtPayload, @Query('tipo') tipo?: string) {
    const filtroTipo = tipo === 'SUPERVISOR' || tipo === 'ADMINISTRADOR' ? tipo : undefined;
    return this.empleadosService.listarAccesos(user, filtroTipo);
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
    await this.planes.exigirEnSucursal(user, actual.sucursal_id, 'personal');

    const datos: Record<string, unknown> = filtrarCampos(body, user);
    if (user.rol !== 'superadmin') {
      const tenantNuevo = valor(datos.tenant_id);
      const sucursalNueva = valor(datos.sucursal_id);
      delete datos.tenant_id;
      delete datos.sucursal_id;
      const cambia =
        (tenantNuevo && tenantNuevo !== actual.tenant_id) ||
        (sucursalNueva && sucursalNueva !== actual.sucursal_id);
      if (cambia) {
        // Mover a otra sucursal (o empresa) solo dentro del alcance del usuario
        const destino = await this.alcanceService.destino(user, {
          tenant_id: tenantNuevo ?? actual.tenant_id,
          sucursal_id: sucursalNueva ?? actual.sucursal_id,
        });
        datos.tenant_id = destino.tenant_id;
        datos.sucursal_id = destino.sucursal_id;
        await this.planes.exigirEnSucursal(user, destino.sucursal_id, 'personal');
      }
    }
    // Mover a otra sucursal o reactivar: respeta el tope del plan
    const sucursalDestino = valor(datos.sucursal_id) ?? actual.sucursal_id;
    const tenantDestino = valor(datos.tenant_id) ?? actual.tenant_id;
    const reactiva = datos.estatus !== undefined && ['true', '1'].includes(String(datos.estatus)) && !actual.estatus;
    if (reactiva || (actual.estatus && sucursalDestino !== actual.sucursal_id)) {
      await this.planes.validarCupo(tenantDestino, sucursalDestino, id);
    }
    if (foto) datos.nuevaFotoArchivo = foto;
    return this.empleadosService.update(id, datos);
  }

  /** Activa o inactiva al empleado (nunca se borra). */
  @Patch(':id/estatus')
  async cambiarEstatus(
    @Param('id') id: string,
    @Body() dto: EstadoDto,
    @CurrentUser() user: JwtPayload,
  ) {
    const actual = await this.empleadosService.findOne(id);
    assertSucursal(user, actual.tenant_id, actual.sucursal_id);
    await this.planes.exigirEnSucursal(user, actual.sucursal_id, 'personal');
    if (dto.activo && !actual.estatus) await this.planes.validarCupo(actual.tenant_id, actual.sucursal_id, id);
    return this.empleadosService.cambiarEstatus(id, dto.activo);
  }

  /** Compatibilidad: DELETE ya no borra, inactiva. */
  @Delete(':id')
  async remove(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    const actual = await this.empleadosService.findOne(id);
    assertSucursal(user, actual.tenant_id, actual.sucursal_id);
    await this.planes.exigirEnSucursal(user, actual.sucursal_id, 'personal');
    return this.empleadosService.cambiarEstatus(id, false);
  }

  /** Da o cambia el acceso de supervisor de un empleado (usuario, contraseña y alcance). */
  @Roles('superadmin', 'admin_empresa')
  @Put(':id/acceso')
  async asignarAcceso(
    @Param('id') id: string,
    @Body() dto: AccesoSupervisorDto,
    @CurrentUser() user: JwtPayload,
  ) {
    const actual = await this.empleadosService.findOne(id);
    assertSucursal(user, actual.tenant_id, actual.sucursal_id);
    await this.planes.exigirEnSucursal(user, actual.sucursal_id, 'supervisores');
    return this.empleadosService.asignarAcceso(
      id,
      {
        ...dto,
        tipo: dto.tipo ?? 'SUPERVISOR',
        alcances: dto.alcances.map((a) => ({ tenant_id: a.tenant_id, sucursal_id: a.sucursal_id ?? null })),
      },
      user,
    );
  }

  /** Suspende o reactiva el acceso de supervisor; el empleado sigue activo. */
  @Roles('superadmin', 'admin_empresa')
  @Patch(':id/acceso/estado')
  async estadoAcceso(
    @Param('id') id: string,
    @Body() dto: EstadoDto,
    @CurrentUser() user: JwtPayload,
  ) {
    const actual = await this.empleadosService.findOne(id);
    assertSucursal(user, actual.tenant_id, actual.sucursal_id);
    await this.planes.exigirEnSucursal(user, actual.sucursal_id, 'supervisores');
    return this.empleadosService.cambiarAcceso(id, dto.activo, user);
  }

  /** Compatibilidad: DELETE ya no borra el acceso, lo suspende. */
  @Roles('superadmin', 'admin_empresa')
  @Delete(':id/acceso')
  async quitarAcceso(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    const actual = await this.empleadosService.findOne(id);
    assertSucursal(user, actual.tenant_id, actual.sucursal_id);
    await this.planes.exigirEnSucursal(user, actual.sucursal_id, 'supervisores');
    return this.empleadosService.cambiarAcceso(id, false, user);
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

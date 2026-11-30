import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { IsBoolean, IsNotEmpty, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { KioscosService } from './kioscos.service';
import { KioscoActual, KioscoGuard } from './kiosco.guard';
import { Kiosco } from './entities/kiosco.entity';
import { CurrentUser, Public, Roles } from '../auth/auth.decorators';
import type { JwtPayload } from '../auth/auth.types';

class CrearKioscoDto {
  @IsString()
  @IsNotEmpty({ message: 'Ponle un nombre al kiosco (ej. "Tableta entrada principal")' })
  @MaxLength(100)
  nombre!: string;

  @IsUUID('all', { message: 'Selecciona la sucursal del kiosco' })
  sucursal_id!: string;
}

class EstadoKioscoDto {
  @IsBoolean()
  activo!: boolean;
}

class FiltroKioscosDto {
  @IsOptional()
  @IsUUID('all')
  tenant_id?: string;

  @IsOptional()
  @IsUUID('all')
  sucursal_id?: string;
}

/**
 * Administración de kioscos: SOLO el superadmin (la activación está ligada al
 * cobro del servicio; puede suspender un kiosco si el cliente no paga).
 * La única ruta para la tableta es GET /kioscos/sesion.
 */
@Roles('superadmin')
@Controller('kioscos')
export class KioscosController {
  constructor(private readonly kioscosService: KioscosService) {}

  /** Datos del kiosco activado (lo usa la tableta para validar su código). */
  @Public()
  @UseGuards(KioscoGuard)
  @Throttle({ default: { limit: 20, ttl: 60_000 } }) // frena intentos de adivinar códigos
  @Get('sesion')
  sesion(@KioscoActual() kiosco: Kiosco) {
    return {
      id: kiosco.id,
      nombre: kiosco.nombre,
      sucursal_nombre: kiosco.sucursal?.nombre ?? null,
      empresa_nombre: kiosco.empresa?.nombre ?? null,
    };
  }

  @Get()
  listar(@Query() filtro: FiltroKioscosDto) {
    return this.kioscosService.listar({
      ...(filtro.tenant_id && { tenant_id: filtro.tenant_id }),
      ...(filtro.sucursal_id && { sucursal_id: filtro.sucursal_id }),
    });
  }

  /** Registra un kiosco y devuelve su código de activación (solo esta vez). */
  @Post()
  async crear(@Body() dto: CrearKioscoDto, @CurrentUser() user: JwtPayload) {
    const sucursal = await this.kioscosService.obtenerSucursal(dto.sucursal_id);
    return this.kioscosService.crear(dto.nombre, sucursal, user.sub);
  }

  /** Genera un código nuevo; el anterior deja de funcionar de inmediato. */
  @Post(':id/regenerar')
  async regenerar(@Param('id') id: string) {
    return this.kioscosService.regenerar(await this.kioscosService.obtener(id));
  }

  /** Activa o suspende el kiosco (el código no cambia). */
  @Patch(':id/estado')
  async cambiarEstado(@Param('id') id: string, @Body() dto: EstadoKioscoDto) {
    return this.kioscosService.cambiarEstado(await this.kioscosService.obtener(id), dto.activo);
  }

  /** Compatibilidad: DELETE ya no borra el kiosco, lo suspende. */
  @Delete(':id')
  async eliminar(@Param('id') id: string) {
    return this.kioscosService.cambiarEstado(await this.kioscosService.obtener(id), false);
  }
}

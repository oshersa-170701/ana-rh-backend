import { BadRequestException, Controller, Get, NotFoundException, Param, Res } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { Response } from 'express';
import * as fs from 'fs';
import * as path from 'path';
import { Empleado } from '../empleados/entities/empleado.entity';
import { CurrentUser, Roles } from '../auth/auth.decorators';
import type { JwtPayload } from '../auth/auth.types';
import { assertSucursal } from '../auth/tenant';

/** Nombres que genera guardarFoto(): <uuid>.jpg */
const NOMBRE_FOTO = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg$/i;

/**
 * Fotos de perfil con sesión. Reemplaza al servidor estático público de
 * /uploads: solo quien tiene al empleado dentro de su alcance (superadmin,
 * administrador de su empresa o su supervisor) puede verlas.
 */
@Roles('superadmin', 'admin_empresa', 'admin_sucursal')
@Controller('archivos')
export class ArchivosController {
  constructor(
    @InjectRepository(Empleado)
    private readonly empleadoRepository: Repository<Empleado>,
  ) {}

  @Get('perfiles/:nombre')
  async fotoPerfil(
    @Param('nombre') nombre: string,
    @CurrentUser() user: JwtPayload,
    @Res() res: Response,
  ) {
    if (!NOMBRE_FOTO.test(nombre)) {
      throw new BadRequestException('Nombre de archivo inválido');
    }

    const empleado = await this.empleadoRepository.findOneBy({
      foto_perfil_url: `uploads/perfiles/${nombre}`,
    });
    if (!empleado) throw new NotFoundException('La foto no existe');
    assertSucursal(user, empleado.tenant_id, empleado.sucursal_id);

    const ruta = path.join(process.cwd(), 'uploads', 'perfiles', nombre);
    if (!fs.existsSync(ruta)) throw new NotFoundException('La foto no existe');

    res.setHeader('Cache-Control', 'private, max-age=3600');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.type('jpg');
    return res.sendFile(ruta);
  }
}

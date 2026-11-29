import { Throttle } from '@nestjs/throttler';
import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  BadRequestException,
} from '@nestjs/common';
import { UsuariosService } from './usuarios.service';
import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { UpdateUsuarioDto } from './dto/update-usuario.dto';
import { CurrentUser, Public, Roles } from '../auth/auth.decorators';
import type { JwtPayload } from '../auth/auth.types';

@Roles('superadmin')
@Controller('usuarios')
export class UsuariosController {
  constructor(private readonly usuariosService: UsuariosService) {}

  /**
   * Crea el primer superadmin SOLO si la tabla está vacía.
   * Las credenciales vienen de SEED_ADMIN_USER / SEED_ADMIN_PASSWORD en .env,
   * nunca del código fuente.
   */
  @Public()
  @Post('seed-admin')
  async seedAdmin() {
    if ((await this.usuariosService.count()) > 0) {
      return { message: 'El sistema ya cuenta con usuarios registrados.' };
    }

    const user = process.env.SEED_ADMIN_USER;
    const password = process.env.SEED_ADMIN_PASSWORD;
    if (!user || !password || password.length < 12) {
      throw new BadRequestException(
        'Define SEED_ADMIN_USER y SEED_ADMIN_PASSWORD (mínimo 12 caracteres) en .env',
      );
    }

    const creado = await this.usuariosService.create({
      user,
      password_hash: password,
      rol: 'superadmin',
    });
    return { message: '¡Superadmin creado con éxito!', usuario: creado.user };
  }

  @Post()
  create(@Body() createUsuarioDto: CreateUsuarioDto) {
    return this.usuariosService.create(createUsuarioDto);
  }

  @Get()
  findAll() {
    return this.usuariosService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.usuariosService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateUsuarioDto: UpdateUsuarioDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.usuariosService.update(id, updateUsuarioDto, user.sub);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.usuariosService.remove(id, user.sub);
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } }) // máx. 10 intentos/min por IP
  @Post('login')
  loginAdmin(@Body() body: { user: string; password_hash: string }) {
    return this.usuariosService.verificarAcceso(body?.user, body?.password_hash);
  }
}

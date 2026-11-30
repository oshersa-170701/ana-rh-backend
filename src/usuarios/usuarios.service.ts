import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { JwtService } from '@nestjs/jwt';
import { In, Repository } from 'typeorm';
import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { UpdateUsuarioDto } from './dto/update-usuario.dto';
import { Usuario } from './entities/usuario.entity';
import { Empresa } from '../empresas/entities/empresa.entity';
import { randomUUID } from 'crypto';
import * as bcrypt from 'bcrypt';
import { JwtPayload } from '../auth/auth.types';

/** Nunca devolvemos el hash, ni el logo completo de cada empresa. */
function vista(usuario: Usuario) {
  const { password_hash, empresas, ...resto } = usuario;
  return {
    ...resto,
    empresas: (empresas ?? []).map((e) => ({ id: e.id, nombre: e.nombre })),
  };
}

@Injectable()
export class UsuariosService {
  constructor(
    @InjectRepository(Usuario)
    private readonly usuarioRepository: Repository<Usuario>,
    @InjectRepository(Empresa)
    private readonly empresaRepository: Repository<Empresa>,
    private readonly jwtService: JwtService,
  ) {}

  private async empresasPorId(ids: string[] | undefined): Promise<Empresa[]> {
    if (!ids?.length) return [];
    const empresas = await this.empresaRepository.find({
      where: { id: In(ids) },
      select: { id: true, nombre: true },
    });
    if (empresas.length !== ids.length) throw new BadRequestException('Alguna empresa no existe');
    return empresas;
  }

  async create(dto: CreateUsuarioDto) {
    const rol = dto.rol ?? 'superadmin';
    if (await this.usuarioRepository.existsBy({ user: dto.user })) {
      throw new ConflictException('Ese usuario ya existe');
    }
    if (rol === 'admin_empresa') {
      throw new BadRequestException('Los administradores se dan de alta como empleados con tipo de acceso ADMINISTRADOR');
    }
    const usuario = this.usuarioRepository.create({
      id: randomUUID(),
      user: dto.user,
      password_hash: await bcrypt.hash(dto.password_hash, 10),
      rol,
      nombre: dto.nombre?.trim() || null,
      activo: true,
      empresas: [],
    });
    return vista(await this.usuarioRepository.save(usuario));
  }

  async count() {
    return await this.usuarioRepository.count();
  }

  async findAll() {
    const usuarios = await this.usuarioRepository.find({
      relations: { empresas: true },
      order: { created_at: 'ASC' },
    });
    return usuarios.map(vista);
  }

  private async findEntity(id: string) {
    const usuario = await this.usuarioRepository.findOne({
      where: { id },
      relations: { empresas: true },
    });
    if (!usuario) throw new NotFoundException('El usuario no fue encontrado');
    return usuario;
  }

  async findOne(id: string) {
    return vista(await this.findEntity(id));
  }

  async update(id: string, dto: UpdateUsuarioDto, actorId: string) {
    const usuario = await this.findEntity(id);
    if (id === actorId && dto.activo === false) {
      throw new BadRequestException('No puedes desactivar tu propia cuenta');
    }
    if (dto.activo === false && usuario.rol === 'superadmin' && usuario.activo) {
      const activos = await this.usuarioRepository.countBy({ rol: 'superadmin', activo: true });
      if (activos <= 1) throw new BadRequestException('Debe quedar al menos un superadmin activo');
    }
    if (dto.password_hash) usuario.password_hash = await bcrypt.hash(dto.password_hash, 10);
    if (dto.nombre !== undefined) usuario.nombre = dto.nombre.trim() || null;
    if (dto.activo !== undefined) usuario.activo = dto.activo;
    if (dto.tenant_ids !== undefined) {
      if (usuario.rol !== 'admin_empresa') {
        throw new BadRequestException('Solo los administradores tienen empresas asignadas');
      }
      if (!dto.tenant_ids.length) {
        throw new BadRequestException('Asigna al menos una empresa al administrador');
      }
      usuario.empresas = await this.empresasPorId(dto.tenant_ids);
    }
    return vista(await this.usuarioRepository.save(usuario));
  }

  /** Nunca se borra una cuenta: se desactiva (se puede reactivar). */
  async remove(id: string, actorId: string) {
    return this.update(id, { activo: false }, actorId);
  }

  async verificarAcceso(user: string, passwordPlana: string) {
    const usuario =
      typeof user === 'string' && user
        ? await this.usuarioRepository.findOne({
            where: { user },
            select: {
              id: true,
              user: true,
              password_hash: true,
              rol: true,
              nombre: true,
              activo: true,
            },
            relations: { empresas: true },
          })
        : null;
    const coincide =
      !!usuario &&
      usuario.activo &&
      typeof passwordPlana === 'string' &&
      (await bcrypt.compare(passwordPlana, usuario.password_hash));

    // Mismo mensaje si el usuario no existe, está inactivo o la contraseña falla.
    // Esta tabla ya solo da acceso al superadmin.
    if (!usuario || !coincide || usuario.rol !== 'superadmin') {
      throw new UnauthorizedException('Credenciales incorrectas');
    }

    const payload: JwtPayload = { sub: usuario.id, rol: usuario.rol };
    return {
      token: await this.jwtService.signAsync(payload),
      id: usuario.id,
      user: usuario.user,
      nombre: usuario.nombre,
      rol: usuario.rol,
      empresas: (usuario.empresas ?? []).map((e) => ({ id: e.id, nombre: e.nombre })),
    };
  }
}

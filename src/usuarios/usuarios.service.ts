import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { JwtService } from '@nestjs/jwt';
import { Repository } from 'typeorm';
import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { UpdateUsuarioDto } from './dto/update-usuario.dto';
import { Usuario } from './entities/usuario.entity';
import { randomUUID } from 'crypto';
import * as bcrypt from 'bcrypt';
import { JwtPayload } from '../auth/auth.types';

/** Nunca devolvemos el hash de la contraseña en las respuestas. */
function sinHash(usuario: Usuario) {
  const { password_hash, ...resto } = usuario;
  return resto;
}

@Injectable()
export class UsuariosService {
  constructor(
    @InjectRepository(Usuario)
    private readonly usuarioRepository: Repository<Usuario>,
    private readonly jwtService: JwtService,
  ) {}

  async create(createUsuarioDto: CreateUsuarioDto) {
    const hashedPassword = await bcrypt.hash(createUsuarioDto.password_hash, 10);

    const nuevoUsuario = this.usuarioRepository.create({
      id: randomUUID(),
      user: createUsuarioDto.user,
      password_hash: hashedPassword,
    });

    return sinHash(await this.usuarioRepository.save(nuevoUsuario));
  }

  async count() {
    return await this.usuarioRepository.count();
  }

  async findAll() {
    return (await this.usuarioRepository.find()).map(sinHash);
  }

  private async findEntity(id: string) {
    const usuario = await this.usuarioRepository.findOneBy({ id });
    if (!usuario) {
      throw new NotFoundException(`El usuario con ID ${id} no fue encontrado`);
    }
    return usuario;
  }

  async findOne(id: string) {
    return sinHash(await this.findEntity(id));
  }

  async update(id: string, updateUsuarioDto: UpdateUsuarioDto) {
    const usuario = await this.findEntity(id);

    if (updateUsuarioDto.password_hash) {
      updateUsuarioDto.password_hash = await bcrypt.hash(
        updateUsuarioDto.password_hash,
        10,
      );
    }

    Object.assign(usuario, updateUsuarioDto);
    return sinHash(await this.usuarioRepository.save(usuario));
  }

  async remove(id: string) {
    const usuario = await this.findEntity(id);
    return sinHash(await this.usuarioRepository.remove(usuario));
  }

  async verificarAcceso(user: string, passwordPlana: string) {
    const usuario =
      typeof user === 'string' && user
        ? await this.usuarioRepository.findOne({
            where: { user },
            select: { id: true, user: true, password_hash: true },
          })
        : null;
    const coincide =
      !!usuario &&
      typeof passwordPlana === 'string' &&
      (await bcrypt.compare(passwordPlana, usuario.password_hash));

    // Mismo mensaje si el usuario no existe o la contraseña falla (evita enumeración)
    if (!usuario || !coincide) {
      throw new UnauthorizedException('Credenciales incorrectas');
    }

    const payload: JwtPayload = { sub: usuario.id, rol: 'superadmin' };
    return {
      token: await this.jwtService.signAsync(payload),
      user: usuario.user,
    };
  }
}

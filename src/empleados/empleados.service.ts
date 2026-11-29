import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { JwtService } from '@nestjs/jwt';
import { FindOptionsWhere, In, IsNull, Not, Repository } from 'typeorm';
import { Empleado } from './entities/empleado.entity';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import sharp from 'sharp';
import * as bcrypt from 'bcrypt';
import { JwtPayload } from '../auth/auth.types';

/** face-api.js produce descriptores de 128 dimensiones. */
const LONGITUD_DESCRIPTOR = 128;
const UMBRAL_DISTANCIA = 0.6;

function esDescriptorValido(valor: unknown): valor is number[] {
  return (
    Array.isArray(valor) &&
    valor.length === LONGITUD_DESCRIPTOR &&
    valor.every((n) => typeof n === 'number' && Number.isFinite(n))
  );
}

function parsearEmbedding(valor: unknown): number[] | null {
  if (valor === undefined || valor === null || valor === '') return null;
  let embedding: unknown = valor;
  if (typeof valor === 'string') {
    try {
      embedding = JSON.parse(valor);
    } catch {
      throw new BadRequestException('face_embedding no es un JSON válido');
    }
  }
  if (!esDescriptorValido(embedding)) {
    throw new BadRequestException(
      `face_embedding debe ser un arreglo de ${LONGITUD_DESCRIPTOR} números`,
    );
  }
  return embedding;
}

@Injectable()
export class EmpleadosService {
  constructor(
    @InjectRepository(Empleado)
    private readonly empleadoRepository: Repository<Empleado>,
    private readonly jwtService: JwtService,
  ) {}

  async create(dto: any, foto: Express.Multer.File) {
    if (!foto?.buffer) {
      throw new BadRequestException('La foto del empleado es obligatoria');
    }
    const embedding = parsearEmbedding(dto.face_embedding);
    const fotoUrl = await this.guardarFoto(foto);

    // Convertimos strings vacíos de FormData a null
    const usuario = dto.user && dto.user.trim() !== '' ? dto.user.trim() : null;
    let contraseniaHash =
      dto.password_hash && dto.password_hash.trim() !== '' ? dto.password_hash : null;

    if (contraseniaHash) {
      contraseniaHash = await bcrypt.hash(contraseniaHash, 10);
    }

    const nuevoEmpleado = this.empleadoRepository.create({
      id: crypto.randomUUID(),
      nombre_completo: dto.nombre_completo,
      curp: dto.curp,
      nss: dto.nss && dto.nss.trim() !== '' ? dto.nss : null,
      salario_diario: dto.salario_diario,
      puesto: dto.puesto,
      foto_perfil_url: fotoUrl,
      face_embedding: embedding,
      estatus: true,
      tenant_id: dto.tenant_id && dto.tenant_id.trim() !== '' ? dto.tenant_id : null,
      sucursal_id:
        dto.sucursal_id && dto.sucursal_id.trim() !== '' ? dto.sucursal_id : null,
      user: usuario,
      password_hash: contraseniaHash,
    } as Partial<Empleado>);
    const guardado = await this.empleadoRepository.save(nuevoEmpleado);
    return this.findOne(guardado.id);
  }

  async update(id: string, dto: any) {
    const empleado = await this.empleadoRepository.findOneBy({ id });
    if (!empleado) throw new NotFoundException('Empleado no encontrado');

    const datosActualizados = { ...dto };

    // 1. Foto nueva si se subió
    if (datosActualizados.nuevaFotoArchivo) {
      empleado.foto_perfil_url = await this.guardarFoto(
        datosActualizados.nuevaFotoArchivo,
      );
      delete datosActualizados.nuevaFotoArchivo;
    }

    // 2. Embedding: se valida si viene; si no viene, se conserva el actual
    if (datosActualizados.face_embedding !== undefined) {
      const embedding = parsearEmbedding(datosActualizados.face_embedding);
      if (embedding) datosActualizados.face_embedding = embedding;
      else delete datosActualizados.face_embedding;
    }

    // 3. Campos opcionales de acceso
    if (datosActualizados.user !== undefined && datosActualizados.user !== null) {
      const userStr = String(datosActualizados.user).trim();
      datosActualizados.user =
        userStr !== '' && userStr !== 'undefined' ? userStr : null;
    } else {
      delete datosActualizados.user;
    }

    if (
      datosActualizados.password_hash !== undefined &&
      datosActualizados.password_hash !== null
    ) {
      const passStr = String(datosActualizados.password_hash).trim();
      if (passStr !== '' && passStr !== 'undefined') {
        datosActualizados.password_hash = await bcrypt.hash(passStr, 10);
      } else {
        delete datosActualizados.password_hash;
      }
    } else {
      delete datosActualizados.password_hash;
    }

    // 4. Estatus llega como string desde FormData
    if (datosActualizados.estatus !== undefined && datosActualizados.estatus !== null) {
      const estatusStr = String(datosActualizados.estatus).trim();
      datosActualizados.estatus = estatusStr === 'true' || estatusStr === '1';
    }

    // 5. Llaves foráneas vacías
    for (const llave of ['tenant_id', 'sucursal_id']) {
      if (datosActualizados[llave] !== undefined) {
        const valor = String(datosActualizados[llave]).trim();
        if (valor === '' || valor === 'undefined' || valor === 'null') {
          delete datosActualizados[llave];
        }
      }
    }

    Object.assign(empleado, datosActualizados);
    await this.empleadoRepository.save(empleado);
    return this.findOne(id);
  }

  private async guardarFoto(foto: Express.Multer.File): Promise<string> {
    const uploadDir = path.join(process.cwd(), 'uploads', 'perfiles');
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

    const nombreUnico = `${crypto.randomUUID()}.jpg`;
    const filePath = path.join(uploadDir, nombreUnico);

    try {
      await sharp(foto.buffer).resize(300, 300).jpeg({ quality: 80 }).toFile(filePath);
    } catch {
      throw new BadRequestException('El archivo enviado no es una imagen válida');
    }
    return `uploads/perfiles/${nombreUnico}`;
  }

  async reconocerRostro(descriptor: unknown, sucursalId: string) {
    if (!esDescriptorValido(descriptor)) {
      throw new BadRequestException(
        `El descriptor debe ser un arreglo de ${LONGITUD_DESCRIPTOR} números`,
      );
    }

    // Solo empleados activos con biometría registrada
    const empleados = await this.empleadoRepository
      .createQueryBuilder('e')
      .addSelect('e.face_embedding')
      .where('e.face_embedding IS NOT NULL')
      .andWhere('e.estatus = :activo', { activo: true })
      .andWhere('e.sucursal_id = :sucursalId', { sucursalId })
      .getMany();

    let mejorCoincidencia: Empleado | null = null;
    let distanciaMinima = UMBRAL_DISTANCIA;

    for (const empleado of empleados) {
      let embedding: unknown;
      try {
        embedding = Array.isArray(empleado.face_embedding)
          ? empleado.face_embedding
          : JSON.parse(empleado.face_embedding);
      } catch {
        continue;
      }
      if (!esDescriptorValido(embedding)) continue;

      const dist = Math.sqrt(
        descriptor.reduce((sum, val, i) => sum + (val - embedding[i]) ** 2, 0),
      );
      if (dist < distanciaMinima) {
        distanciaMinima = dist;
        mejorCoincidencia = empleado;
      }
    }

    if (!mejorCoincidencia) return null;

    return {
      id: mejorCoincidencia.id,
      tenant_id: mejorCoincidencia.tenant_id,
      nombre: mejorCoincidencia.nombre_completo,
      puesto: mejorCoincidencia.puesto,
    };
  }

  /** Supervisores (empleados con acceso) de las empresas indicadas (undefined = todas). */
  async listarSupervisores(tenantIds?: string[]) {
    if (tenantIds && !tenantIds.length) return [];
    return this.empleadoRepository.find({
      where: { user: Not(IsNull()), ...(tenantIds && { tenant_id: In(tenantIds) }) },
      relations: { empresa: true, sucursal: true },
      select: {
        id: true,
        nombre_completo: true,
        puesto: true,
        user: true,
        estatus: true,
        alcance_supervisor: true,
        tenant_id: true,
        sucursal_id: true,
        empresa: { id: true, nombre: true },
        sucursal: { id: true, nombre: true },
      },
      order: { nombre_completo: 'ASC' },
    });
  }

  /**
   * Da (o actualiza) el acceso de supervisor a un empleado. La contraseña es
   * obligatoria la primera vez; después solo si se quiere cambiar.
   */
  async asignarAcceso(
    id: string,
    datos: { user: string; password?: string; alcance: 'SUCURSAL' | 'EMPRESA' },
  ) {
    const empleado = await this.empleadoRepository.findOne({
      where: { id },
      select: { id: true, user: true, password_hash: true, estatus: true },
    });
    if (!empleado) throw new NotFoundException('El colaborador no existe');
    if (!empleado.estatus) throw new BadRequestException('El colaborador está dado de baja');

    const user = datos.user.trim();
    const ocupadoEmpleado = await this.empleadoRepository.findOne({ where: { user }, select: { id: true } });
    const [ocupadoUsuario] = await this.empleadoRepository.manager.query(
      'SELECT 1 FROM usuarios WHERE user = ? LIMIT 1',
      [user],
    );
    if ((ocupadoEmpleado && ocupadoEmpleado.id !== id) || ocupadoUsuario) {
      throw new ConflictException('Ese usuario ya existe');
    }
    if (!empleado.password_hash && !datos.password) {
      throw new BadRequestException('Asigna una contraseña');
    }

    await this.empleadoRepository.update(id, {
      user,
      alcance_supervisor: datos.alcance,
      ...(datos.password && { password_hash: await bcrypt.hash(datos.password, 10) }),
    });
    return { id, user, alcance_supervisor: datos.alcance };
  }

  /** Quita el acceso de supervisor (el empleado sigue activo y checando). */
  async quitarAcceso(id: string) {
    await this.empleadoRepository.update(id, {
      user: null,
      password_hash: null,
      alcance_supervisor: 'SUCURSAL',
    });
    return { id, acceso: false };
  }

  /** Lista empleados; `filtro` limita por tenant/sucursal (supervisores). */
  async findAll(filtro: FindOptionsWhere<Empleado> = {}) {
    return await this.empleadoRepository.find({
      where: filtro,
      relations: { empresa: true, sucursal: true },
    });
  }

  async findOne(id: string) {
    const empleado = await this.empleadoRepository.findOne({
      where: { id },
      relations: { empresa: true, sucursal: true },
    });
    if (!empleado) throw new NotFoundException('Empleado no encontrado');
    return empleado;
  }

  async remove(id: string) {
    const empleado = await this.empleadoRepository.findOneBy({ id });
    if (!empleado) {
      throw new NotFoundException('Empleado no encontrado');
    }

    if (empleado.foto_perfil_url) {
      const uploadsDir = path.join(process.cwd(), 'uploads');
      const rutaFisicaFoto = path.resolve(process.cwd(), empleado.foto_perfil_url);
      try {
        // Solo borramos archivos que realmente vivan dentro de /uploads
        if (
          rutaFisicaFoto.startsWith(uploadsDir + path.sep) &&
          fs.existsSync(rutaFisicaFoto)
        ) {
          fs.unlinkSync(rutaFisicaFoto);
        }
      } catch (error) {
        console.error('No se pudo eliminar el archivo físico en el servidor:', error);
      }
    }

    return await this.empleadoRepository.delete(id);
  }

  async loginEmpleado(user: string, passwordPlana: string) {
    const empleado =
      typeof user === 'string' && user
        ? await this.empleadoRepository
            .createQueryBuilder('e')
            .addSelect('e.password_hash')
            .leftJoinAndSelect('e.sucursal', 'sucursal')
            .leftJoinAndSelect('e.empresa', 'empresa')
            .where('e.user = :user', { user })
            .getOne()
        : null;

    const passwordValida =
      !!empleado?.password_hash &&
      empleado.estatus &&
      typeof passwordPlana === 'string' &&
      (await bcrypt.compare(passwordPlana, empleado.password_hash));

    // Un solo mensaje para cualquier fallo (evita enumeración de usuarios)
    if (!empleado || !passwordValida) {
      throw new UnauthorizedException('Credenciales incorrectas');
    }

    // El AuthGuard recarga empresa, sucursal y alcance en cada petición
    const payload: JwtPayload = { sub: empleado.id, rol: 'admin_sucursal' };

    return {
      id: empleado.id,
      nombre_completo: empleado.nombre_completo,
      puesto: empleado.puesto,
      tenant_id: empleado.tenant_id,
      sucursal_id: empleado.sucursal_id,
      alcance: empleado.alcance_supervisor,
      empresa_nombre: empleado.empresa ? empleado.empresa.nombre : 'Empresa Principal',
      sucursal_nombre: empleado.sucursal ? empleado.sucursal.nombre : 'Sucursal Base',
      token: await this.jwtService.signAsync(payload),
    };
  }
}

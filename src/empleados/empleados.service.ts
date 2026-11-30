import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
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
import { AlcanceSupervisorItem, JwtPayload, ROL_POR_TIPO, TipoAcceso } from '../auth/auth.types';
import { assertTenant } from '../auth/tenant';
import { SupervisorAlcance } from './entities/supervisor-alcance.entity';
import { SupervisorJefe } from './entities/supervisor-jefe.entity';
import { LIMITE_EMPLEADOS_DEFECTO } from '../auth/planes.service';

/** Alcance con nombres, para mostrarlo en pantalla. */
export interface AlcanceConNombres extends AlcanceSupervisorItem {
  empresa_nombre: string;
  sucursal_nombre: string | null;
}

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

  /** Alcances vigentes (con nombres) de varios supervisores. */
  async alcancesDe(empleadoIds: string[]): Promise<Map<string, AlcanceConNombres[]>> {
    const mapa = new Map<string, AlcanceConNombres[]>();
    if (!empleadoIds.length) return mapa;
    const filas: (AlcanceConNombres & { empleado_id: string })[] = await this.empleadoRepository.manager.query(
      `SELECT a.empleado_id, a.tenant_id, em.nombre AS empresa_nombre, a.sucursal_id, s.nombre AS sucursal_nombre
         FROM supervisor_alcances a
         JOIN empresas em ON em.id = a.tenant_id
         LEFT JOIN sucursales s ON s.id = a.sucursal_id
        WHERE a.inactivado_at IS NULL AND a.empleado_id IN (?)
        ORDER BY em.nombre, s.nombre`,
      [empleadoIds],
    );
    for (const f of filas) {
      const { empleado_id, ...alcance } = f;
      mapa.set(empleado_id, [...(mapa.get(empleado_id) ?? []), { ...alcance, sucursal_id: alcance.sucursal_id ?? null }]);
    }
    return mapa;
  }

  /**
   * Empleados con acceso (supervisores y administradores) que trabajan en, o
   * supervisan, alguna de las empresas indicadas (undefined = todas).
   * Incluye su tipo y sus alcances; tipo filtra por SUPERVISOR o ADMINISTRADOR.
   */
  /** Administradores a cargo (vigentes) de varios supervisores. */
  async jefesDe(supervisorIds: string[]): Promise<Map<string, { id: string; nombre: string }[]>> {
    const mapa = new Map<string, { id: string; nombre: string }[]>();
    if (!supervisorIds.length) return mapa;
    const filas: { supervisor_id: string; id: string; nombre: string }[] = await this.empleadoRepository.manager.query(
      `SELECT j.supervisor_id, a.id, a.nombre_completo AS nombre
         FROM supervisor_jefes j JOIN empleados a ON a.id = j.admin_id
        WHERE j.inactivado_at IS NULL AND j.supervisor_id IN (?)
        ORDER BY a.nombre_completo`,
      [supervisorIds],
    );
    for (const f of filas) mapa.set(f.supervisor_id, [...(mapa.get(f.supervisor_id) ?? []), { id: f.id, nombre: f.nombre }]);
    return mapa;
  }

  /** Empresas (vigentes) de un conjunto de administradores. */
  private async empresasDeAdmins(adminIds: string[]): Promise<Set<string>> {
    if (!adminIds.length) return new Set();
    const filas: { tenant_id: string }[] = await this.empleadoRepository.manager.query(
      'SELECT DISTINCT tenant_id FROM supervisor_alcances WHERE inactivado_at IS NULL AND empleado_id IN (?)',
      [adminIds],
    );
    return new Set(filas.map((f) => f.tenant_id));
  }

  /**
   * Empleados con acceso. Superadmin: todos. Administrador: él mismo y los
   * supervisores a su cargo. Incluye tipo, alcances, plan (administradores)
   * y administradores a cargo (supervisores).
   */
  async listarAccesos(actor: JwtPayload, tipo?: TipoAcceso) {
    let filtroIds: string[] | undefined;
    if (actor.rol !== 'superadmin') {
      const propios: { supervisor_id: string }[] = await this.empleadoRepository.manager.query(
        'SELECT supervisor_id FROM supervisor_jefes WHERE inactivado_at IS NULL AND admin_id = ?',
        [actor.sub],
      );
      filtroIds = [actor.sub, ...propios.map((p) => p.supervisor_id)];
    }
    const lista = await this.listarSupervisores(undefined, tipo, filtroIds);
    const jefes = await this.jefesDe(lista.map((e) => e.id));
    return lista.map((e) => ({ ...e, jefes: jefes.get(e.id) ?? [] }));
  }

  async listarSupervisores(tenantIds?: string[], tipo?: TipoAcceso, ids?: string[]) {
    if (tenantIds && !tenantIds.length) return [];
    if (ids && !ids.length) return [];
    const todos = await this.empleadoRepository.find({
      where: { user: Not(IsNull()), ...(tipo && { tipo_acceso: tipo }), ...(ids && { id: In(ids) }) },
      relations: { empresa: true, sucursal: true },
      select: {
        id: true,
        nombre_completo: true,
        puesto: true,
        curp: true,
        foto_perfil_url: true,
        tipo_acceso: true,
        plan: true,
        limite_empleados: true,
        user: true,
        estatus: true,
        acceso_activo: true,
        tenant_id: true,
        sucursal_id: true,
        empresa: { id: true, nombre: true },
        sucursal: { id: true, nombre: true },
      },
      order: { nombre_completo: 'ASC' },
    });
    const alcances = await this.alcancesDe(todos.map((e) => e.id));
    return todos
      .map((e) => ({ ...e, alcances: alcances.get(e.id) ?? [] }))
      .filter(
        (e) =>
          !tenantIds ||
          (e.tenant_id && tenantIds.includes(e.tenant_id)) ||
          e.alcances.some((a) => tenantIds.includes(a.tenant_id)),
      );
  }

  /**
   * Da (o actualiza) el acceso de supervisor: usuario, contraseña (obligatoria
   * la primera vez) y las empresas/sucursales que supervisa. Quien lo edita
   * solo cambia los alcances de las empresas que él administra; los demás se
   * conservan. Los alcances que se quitan se inactivan, no se borran.
   */
  async asignarAcceso(
    id: string,
    datos: {
      user: string;
      password?: string;
      tipo: TipoAcceso;
      alcances: AlcanceSupervisorItem[];
      /** Supervisor: administradores a cargo (el superadmin los elige). */
      jefes?: string[];
      /** Administrador: plan y tope de empleados por sucursal (solo superadmin). */
      plan?: 'BASICO' | 'INTEGRAL';
      limite_empleados?: number;
    },
    actor: JwtPayload,
  ) {
    const empleado = await this.empleadoRepository.findOne({
      where: { id },
      select: { id: true, user: true, password_hash: true, estatus: true, tipo_acceso: true, plan: true, limite_empleados: true },
    });
    if (!empleado) throw new NotFoundException('El colaborador no existe');
    if (!empleado.estatus) throw new BadRequestException('El colaborador está inactivo');
    if (actor.sub === id) throw new ForbiddenException('No puedes modificar tu propio acceso');
    // Solo el superadmin da o toca accesos de administrador
    if (actor.rol !== 'superadmin' && (datos.tipo === 'ADMINISTRADOR' || empleado.tipo_acceso === 'ADMINISTRADOR')) {
      throw new ForbiddenException('Solo el superadmin administra a los administradores');
    }
    // Usuario y contraseña: el administrador solo pone los iniciales al dar un
    // acceso nuevo; cambiarlos después es exclusivo del superadmin.
    if (actor.rol !== 'superadmin' && empleado.user) {
      if (datos.user.trim() !== empleado.user || datos.password) {
        throw new ForbiddenException('Solo el superadmin puede cambiar usuario y contraseña');
      }
    }
    // El administrador siempre tiene empresas completas
    if (datos.tipo === 'ADMINISTRADOR') {
      datos.alcances = datos.alcances.map((a) => ({ tenant_id: a.tenant_id, sucursal_id: null }));
    }

    // Supervisor: siempre bajo el mando de uno o más administradores
    let jefesFinales: string[] = [];
    if (datos.tipo === 'SUPERVISOR') {
      const actuales = ((await this.jefesDe([id])).get(id) ?? []).map((j) => j.id);
      if (actor.rol === 'superadmin') {
        jefesFinales = [...new Set(datos.jefes ?? actuales)];
        if (!jefesFinales.length) throw new BadRequestException('Elige al menos un administrador a cargo del supervisor');
        const admins: { id: string }[] = await this.empleadoRepository.manager.query(
          "SELECT id FROM empleados WHERE id IN (?) AND tipo_acceso = 'ADMINISTRADOR'",
          [jefesFinales],
        );
        if (admins.length !== jefesFinales.length) throw new BadRequestException('Algún administrador elegido no es válido');
      } else {
        // El administrador solo maneja a sus supervisores (o da acceso a alguien sin jefe)
        if (actuales.length && !actuales.includes(actor.sub)) {
          throw new ForbiddenException('Este supervisor está a cargo de otro administrador');
        }
        jefesFinales = [...new Set([...actuales, actor.sub])];
      }
      // Sus empresas solo pueden ser de sus administradores
      const permitidas = await this.empresasDeAdmins(jefesFinales);
      const fuera = datos.alcances.find((a) => !permitidas.has(a.tenant_id));
      if (fuera) throw new BadRequestException('Alguna empresa no pertenece a los administradores a cargo del supervisor');
    }
    if (actor.rol !== 'superadmin' && (datos.plan || datos.limite_empleados)) {
      throw new ForbiddenException('Solo el superadmin asigna planes');
    }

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

    // Normaliza: "toda la empresa" absorbe sus sucursales; sin repetidos
    const nuevos = new Map<string, AlcanceSupervisorItem>();
    const empresasCompletas = new Set(datos.alcances.filter((a) => !a.sucursal_id).map((a) => a.tenant_id));
    for (const a of datos.alcances) {
      if (a.sucursal_id && empresasCompletas.has(a.tenant_id)) continue;
      nuevos.set(`${a.tenant_id}|${a.sucursal_id ?? ''}`, { tenant_id: a.tenant_id, sucursal_id: a.sucursal_id ?? null });
    }
    if (!nuevos.size) throw new BadRequestException('Elige al menos una empresa o sucursal a supervisar');

    for (const a of nuevos.values()) {
      assertTenant(actor, a.tenant_id); // el administrador solo asigna en sus empresas
      if (a.sucursal_id) {
        const [ok] = await this.empleadoRepository.manager.query(
          'SELECT 1 FROM sucursales WHERE id = ? AND tenant_id = ? LIMIT 1',
          [a.sucursal_id, a.tenant_id],
        );
        if (!ok) throw new BadRequestException('Alguna sucursal no pertenece a la empresa elegida');
      }
    }

    const enAlcanceDelActor = (tenantId: string) => {
      try {
        assertTenant(actor, tenantId);
        return true;
      } catch {
        return false;
      }
    };

    await this.empleadoRepository.manager.transaction(async (manager) => {
      const repo = manager.getRepository(SupervisorAlcance);
      const vigentes = await repo.find({ where: { empleado_id: id } });
      for (const v of vigentes) {
        const clave = `${v.tenant_id}|${v.sucursal_id ?? ''}`;
        if (nuevos.has(clave)) nuevos.delete(clave); // ya existe: se conserva
        else if (enAlcanceDelActor(v.tenant_id)) await repo.softDelete(v.id);
      }
      for (const a of nuevos.values()) {
        await repo.insert({ id: crypto.randomUUID(), empleado_id: id, ...a, creado_por: actor.sub });
      }
      // Administradores a cargo (solo supervisores): los quitados se inactivan
      const jefesRepo = manager.getRepository(SupervisorJefe);
      const ligas = await jefesRepo.find({ where: { supervisor_id: id } });
      for (const l of ligas) if (!jefesFinales.includes(l.admin_id)) await jefesRepo.softDelete(l.id);
      for (const adminId of jefesFinales) {
        if (!ligas.some((l) => l.admin_id === adminId)) {
          await jefesRepo.insert({ id: crypto.randomUUID(), supervisor_id: id, admin_id: adminId, creado_por: actor.sub });
        }
      }

      const conEmpresaCompleta = await repo.count({ where: { empleado_id: id, sucursal_id: IsNull() } });
      const esAdmin = datos.tipo === 'ADMINISTRADOR';
      await manager.getRepository(Empleado).update(id, {
        user,
        tipo_acceso: datos.tipo,
        acceso_activo: true,
        // Plan: solo administradores (por defecto el actual o integral)
        plan: esAdmin ? datos.plan ?? empleado.plan ?? 'INTEGRAL' : null,
        limite_empleados: esAdmin ? datos.limite_empleados ?? empleado.limite_empleados ?? LIMITE_EMPLEADOS_DEFECTO : null,
        // Columna anterior, solo informativa
        alcance_supervisor: conEmpresaCompleta ? 'EMPRESA' : 'SUCURSAL',
        ...(datos.password && { password_hash: await bcrypt.hash(datos.password, 10) }),
      });
    });

    return { id, user, tipo_acceso: datos.tipo, alcances: (await this.alcancesDe([id])).get(id) ?? [] };
  }

  /**
   * Alta con usuario desde el formulario del superadmin: si no tiene tipo ni
   * alcances, queda como supervisor de su propia sucursal.
   */
  async accesoInicial(id: string, actor: JwtPayload) {
    const e = await this.empleadoRepository.findOne({
      where: { id },
      select: { id: true, user: true, tipo_acceso: true, tenant_id: true, sucursal_id: true },
    });
    if (!e?.user || e.tipo_acceso || !e.tenant_id) return;
    const [ya] = await this.empleadoRepository.manager.query(
      'SELECT 1 FROM supervisor_alcances WHERE empleado_id = ? AND inactivado_at IS NULL LIMIT 1',
      [id],
    );
    await this.empleadoRepository.update(id, { tipo_acceso: 'SUPERVISOR' });
    if (!ya) {
      await this.empleadoRepository.manager.getRepository(SupervisorAlcance).insert({
        id: crypto.randomUUID(),
        empleado_id: id,
        tenant_id: e.tenant_id,
        sucursal_id: e.sucursal_id,
        creado_por: actor.sub,
      });
    }
  }

  /**
   * Suspende o reactiva el acceso de supervisor sin borrar su usuario
   * (el empleado sigue activo y checando).
   */
  async cambiarAcceso(id: string, activo: boolean, actor: JwtPayload) {
    const empleado = await this.empleadoRepository.findOne({
      where: { id },
      select: { id: true, user: true, tipo_acceso: true },
    });
    if (!empleado?.user) throw new BadRequestException('El colaborador no tiene acceso al panel');
    if (actor.rol !== 'superadmin' && empleado.tipo_acceso === 'ADMINISTRADOR') {
      throw new ForbiddenException('Solo el superadmin administra a los administradores');
    }
    if (actor.rol === 'admin_empresa') {
      const jefes = ((await this.jefesDe([id])).get(id) ?? []).map((j) => j.id);
      if (!jefes.includes(actor.sub)) throw new ForbiddenException('Este supervisor está a cargo de otro administrador');
    }
    await this.empleadoRepository.update(id, { acceso_activo: activo });
    return { id, acceso_activo: activo };
  }

  /** Lista empleados; `filtro` limita por tenant/sucursal (supervisores). */
  async findAll(filtro: FindOptionsWhere<Empleado> = {}) {
    return await this.empleadoRepository.find({
      where: filtro,
      relations: { empresa: true, sucursal: true },
      order: { nombre_completo: 'ASC' },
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

  /** Nunca se borra: el empleado queda inactivo (con su foto e historial). */
  async cambiarEstatus(id: string, activo: boolean) {
    const empleado = await this.empleadoRepository.findOneBy({ id });
    if (!empleado) throw new NotFoundException('Empleado no encontrado');
    await this.empleadoRepository.update(id, { estatus: activo });
    return { id, estatus: activo };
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
      empleado.acceso_activo &&
      !!empleado.tipo_acceso &&
      typeof passwordPlana === 'string' &&
      (await bcrypt.compare(passwordPlana, empleado.password_hash));

    // Un solo mensaje para cualquier fallo (evita enumeración de usuarios)
    if (!empleado || !passwordValida) {
      throw new UnauthorizedException('Credenciales incorrectas');
    }

    // El rol sale del tipo de acceso; el AuthGuard recarga alcances en cada petición
    const payload: JwtPayload = { sub: empleado.id, rol: ROL_POR_TIPO[empleado.tipo_acceso!] };

    return {
      id: empleado.id,
      nombre_completo: empleado.nombre_completo,
      puesto: empleado.puesto,
      tenant_id: empleado.tenant_id,
      sucursal_id: empleado.sucursal_id,
      tipo_acceso: empleado.tipo_acceso,
      rol: ROL_POR_TIPO[empleado.tipo_acceso!],
      alcances: (await this.alcancesDe([empleado.id])).get(empleado.id) ?? [],
      empresa_nombre: empleado.empresa ? empleado.empresa.nombre : 'Empresa Principal',
      sucursal_nombre: empleado.sucursal ? empleado.sucursal.nombre : 'Sucursal Base',
      token: await this.jwtService.signAsync(payload),
    };
  }
}

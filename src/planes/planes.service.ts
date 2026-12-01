import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { randomUUID } from 'crypto';
import { Plan, SucursalPlan } from './planes.entities';
import type { JwtPayload } from '../auth/auth.types';
import { sucursalesPermitidas } from '../auth/tenant';

/** Módulos que el plan deja ver o consultar. */
export const MODULOS = {
  personal: 'Mi personal',
  asistencias: 'Asistencias',
  horarios: 'Horarios',
  calendario: 'Calendario laboral',
  nomina: 'Nómina (prenómina)',
  supervisores: 'Supervisores',
} as const;

/** Funciones adicionales dentro de los módulos. */
export const FUNCIONES = {
  incidencias: 'Registrar incidencias',
  horasExtra: 'Aprobar horas extra',
  exportacion: 'Exportar a Excel',
  kioscoSinConexion: 'Kiosco sin internet',
} as const;

export type Permiso = keyof typeof MODULOS | keyof typeof FUNCIONES;
export const PERMISOS = [...Object.keys(MODULOS), ...Object.keys(FUNCIONES)] as Permiso[];
const NOMBRES: Record<Permiso, string> = { ...MODULOS, ...FUNCIONES };

const todos = (valor: boolean) => Object.fromEntries(PERMISOS.map((p) => [p, valor])) as Record<Permiso, boolean>;

/** Plan vigente de una sucursal. */
export interface PlanSucursal {
  plan_id: string;
  nombre: string;
  limite_empleados: number;
  vigente_hasta: string | null;
  vencido: boolean;
  /** Permisos efectivos (si venció, solo la consulta de asistencias). */
  permisos: Record<Permiso, boolean>;
}

function hoy(): string {
  const d = new Date();
  const dos = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
}

/** Normaliza los permisos recibidos: solo claves conocidas, en booleano. */
export function normalizarPermisos(entrada: Record<string, unknown> | undefined): Record<Permiso, boolean> {
  return Object.fromEntries(PERMISOS.map((p) => [p, entrada?.[p] === true])) as Record<Permiso, boolean>;
}

/**
 * Planes: el superadmin los crea y asigna uno a cada sucursal. El
 * administrador y sus supervisores trabajan con el plan de cada sucursal que
 * manejan. Una sucursal sin plan asignado no tiene restricciones.
 */
@Injectable()
export class PlanesService {
  constructor(
    @InjectRepository(Plan) private readonly planRepo: Repository<Plan>,
    @InjectRepository(SucursalPlan) private readonly asignacionRepo: Repository<SucursalPlan>,
    private readonly dataSource: DataSource,
  ) {}

  // ── Catálogo ───────────────────────────────────────────────

  async listar() {
    const planes = await this.planRepo.find({ order: { nombre: 'ASC' } });
    const usos: { plan_id: string; total: string }[] = await this.dataSource.query(
      'SELECT plan_id, COUNT(*) AS total FROM sucursal_planes WHERE inactivado_at IS NULL GROUP BY plan_id',
    );
    const porPlan = new Map(usos.map((u) => [u.plan_id, Number(u.total)]));
    return planes.map((p) => ({ ...p, funciones: normalizarPermisos(p.funciones), sucursales_asignadas: porPlan.get(p.id) ?? 0 }));
  }

  async obtener(id: string) {
    const plan = await this.planRepo.findOneBy({ id });
    if (!plan) throw new NotFoundException('El plan no existe');
    return plan;
  }

  async crear(dto: Partial<Plan>) {
    const plan = this.planRepo.create({
      id: randomUUID(),
      nombre: dto.nombre!.trim(),
      descripcion: dto.descripcion?.trim() || null,
      precio_configuracion: dto.precio_configuracion ?? 0,
      precio_mensual: dto.precio_mensual ?? 0,
      limite_empleados: dto.limite_empleados ?? 25,
      funciones: normalizarPermisos(dto.funciones),
      activo: true,
    });
    return this.planRepo.save(plan);
  }

  async actualizar(id: string, dto: Partial<Plan>) {
    const plan = await this.obtener(id);
    if (dto.nombre !== undefined) plan.nombre = dto.nombre.trim();
    if (dto.descripcion !== undefined) plan.descripcion = dto.descripcion?.trim() || null;
    if (dto.precio_configuracion !== undefined) plan.precio_configuracion = dto.precio_configuracion;
    if (dto.precio_mensual !== undefined) plan.precio_mensual = dto.precio_mensual;
    if (dto.limite_empleados !== undefined) plan.limite_empleados = dto.limite_empleados;
    if (dto.funciones !== undefined) plan.funciones = normalizarPermisos(dto.funciones);
    return this.planRepo.save(plan);
  }

  /** Nunca se borra: se inactiva (no se asigna a sucursales nuevas). */
  async cambiarEstado(id: string, activo: boolean) {
    const plan = await this.obtener(id);
    plan.activo = activo;
    return this.planRepo.save(plan);
  }

  // ── Asignación por sucursal ────────────────────────────────

  /** Sucursales con su empresa, administradores, plan vigente y colaboradores activos. */
  async sucursales() {
    const filas: any[] = await this.dataSource.query(
      `SELECT s.id, s.nombre, s.activo, s.tenant_id, em.nombre AS empresa,
              sp.plan_id, sp.vigente_desde, sp.vigente_hasta, sp.notas, p.nombre AS plan_nombre, p.limite_empleados,
              (SELECT COUNT(*) FROM empleados e WHERE e.sucursal_id = s.id AND e.estatus = 1) AS colaboradores,
              (SELECT GROUP_CONCAT(DISTINCT ad.nombre_completo ORDER BY ad.nombre_completo SEPARATOR ', ')
                 FROM supervisor_alcances a JOIN empleados ad ON ad.id = a.empleado_id
                WHERE a.tenant_id = s.tenant_id AND a.inactivado_at IS NULL AND ad.tipo_acceso = 'ADMINISTRADOR') AS administradores
         FROM sucursales s
         JOIN empresas em ON em.id = s.tenant_id
         LEFT JOIN sucursal_planes sp ON sp.sucursal_id = s.id AND sp.inactivado_at IS NULL
         LEFT JOIN planes p ON p.id = sp.plan_id
        ORDER BY em.nombre, s.nombre`,
    );
    const hoyStr = hoy();
    return filas.map((f) => ({
      id: f.id,
      nombre: f.nombre,
      activo: !!Number(f.activo),
      tenant_id: f.tenant_id,
      empresa: f.empresa,
      administradores: f.administradores ?? null,
      colaboradores: Number(f.colaboradores),
      plan: f.plan_id
        ? {
            plan_id: f.plan_id,
            nombre: f.plan_nombre,
            limite_empleados: Number(f.limite_empleados),
            vigente_desde: f.vigente_desde,
            vigente_hasta: f.vigente_hasta,
            vencido: !!f.vigente_hasta && f.vigente_hasta < hoyStr,
            notas: f.notas,
          }
        : null,
    }));
  }

  /** Asigna (o cambia) el plan de una sucursal; la asignación anterior se inactiva. */
  async asignar(sucursalId: string, dto: { plan_id: string; vigente_hasta?: string | null; notas?: string }, actor: JwtPayload) {
    const [sucursal] = await this.dataSource.query('SELECT id FROM sucursales WHERE id = ?', [sucursalId]);
    if (!sucursal) throw new NotFoundException('La sucursal no existe');
    const plan = await this.obtener(dto.plan_id);
    if (!plan.activo) throw new BadRequestException('El plan está inactivo; reactívalo para asignarlo');
    if (dto.vigente_hasta && dto.vigente_hasta < hoy()) {
      throw new BadRequestException('La fecha de vencimiento no puede ser anterior a hoy');
    }
    // Tope: no se puede asignar un plan con menos lugares que los colaboradores activos
    const [{ total }] = await this.dataSource.query(
      'SELECT COUNT(*) AS total FROM empleados WHERE sucursal_id = ? AND estatus = 1',
      [sucursalId],
    );
    if (Number(total) > plan.limite_empleados) {
      throw new BadRequestException(
        `La sucursal tiene ${total} colaboradores activos y el plan permite ${plan.limite_empleados}. Elige otro plan o inactiva colaboradores.`,
      );
    }
    await this.dataSource.transaction(async (manager) => {
      await manager.getRepository(SucursalPlan).softDelete({ sucursal_id: sucursalId });
      await manager.getRepository(SucursalPlan).insert({
        id: randomUUID(),
        sucursal_id: sucursalId,
        plan_id: plan.id,
        vigente_desde: hoy(),
        vigente_hasta: dto.vigente_hasta || null,
        notas: dto.notas?.trim() || null,
        creado_por: actor.sub,
      });
    });
    return this.planDeSucursal(sucursalId);
  }

  /** Deja la sucursal sin plan (sin restricciones); la asignación queda en el historial. */
  async quitar(sucursalId: string) {
    await this.asignacionRepo.softDelete({ sucursal_id: sucursalId });
    return { sucursal_id: sucursalId, plan: null };
  }

  // ── Permisos efectivos ─────────────────────────────────────

  async planDeSucursal(sucursalId: string | null | undefined): Promise<PlanSucursal | null> {
    if (!sucursalId) return null;
    const [f] = await this.dataSource.query(
      `SELECT sp.plan_id, sp.vigente_hasta, p.nombre, p.limite_empleados, p.funciones
         FROM sucursal_planes sp JOIN planes p ON p.id = sp.plan_id
        WHERE sp.sucursal_id = ? AND sp.inactivado_at IS NULL LIMIT 1`,
      [sucursalId],
    );
    if (!f) return null;
    const vencido = !!f.vigente_hasta && f.vigente_hasta < hoy();
    const funciones = typeof f.funciones === 'string' ? JSON.parse(f.funciones) : f.funciones;
    return {
      plan_id: f.plan_id,
      nombre: f.nombre,
      limite_empleados: Number(f.limite_empleados),
      vigente_hasta: f.vigente_hasta,
      vencido,
      // Vencido: solo queda la consulta de asistencias (el kiosco sigue registrando)
      permisos: vencido ? { ...todos(false), asistencias: true } : normalizarPermisos(funciones),
    };
  }

  /** Permisos de una sucursal (sin plan = todo permitido). */
  async permisosDeSucursal(sucursalId: string | null | undefined): Promise<Record<Permiso, boolean>> {
    return (await this.planDeSucursal(sucursalId))?.permisos ?? todos(true);
  }

  private error(permiso: Permiso, plan: PlanSucursal | null) {
    return new ForbiddenException({
      statusCode: 403,
      codigo: 'PLAN_NO_INCLUYE',
      message: plan?.vencido
        ? `El plan ${plan.nombre} de esta sucursal venció el ${plan.vigente_hasta}. Pide al administrador del sistema renovarlo.`
        : `El plan ${plan?.nombre ?? ''} de esta sucursal no incluye «${NOMBRES[permiso]}». Pide al administrador del sistema cambiar de plan.`,
    });
  }

  /** 403 si el plan de la sucursal no incluye el permiso (el superadmin no tiene restricciones). */
  async exigirEnSucursal(actor: JwtPayload | null, sucursalId: string | null | undefined, permiso: Permiso) {
    if (actor?.rol === 'superadmin') return;
    const plan = await this.planDeSucursal(sucursalId);
    if (plan && !plan.permisos[permiso]) throw this.error(permiso, plan);
  }

  /**
   * Para pantallas por empresa: con sucursal, esa sucursal; sin sucursal,
   * basta con que alguna sucursal activa de la empresa lo incluya.
   */
  async exigirEnAlcance(actor: JwtPayload, tenantId: string | null | undefined, sucursalId: string | null | undefined, permiso: Permiso) {
    if (actor.rol === 'superadmin') return;
    if (sucursalId) return this.exigirEnSucursal(actor, sucursalId, permiso);
    const visibles = tenantId ? sucursalesPermitidas(actor, tenantId) : null;
    const permitidas = await this.sucursalesConPermiso(tenantId, permiso, visibles);
    if (permitidas !== null && !permitidas.length) throw this.error(permiso, null);
  }

  /** Sucursales activas de la empresa que tienen el permiso (null = la empresa no tiene sucursales). */
  async sucursalesConPermiso(
    tenantId: string | null | undefined,
    permiso: Permiso,
    soloEstas: string[] | null = null,
  ): Promise<string[] | null> {
    if (!tenantId) return null;
    let sucursales: { id: string }[] = await this.dataSource.query(
      'SELECT id FROM sucursales WHERE tenant_id = ? AND activo = 1',
      [tenantId],
    );
    if (soloEstas) sucursales = sucursales.filter((s) => soloEstas.includes(s.id));
    if (!sucursales.length) return null;
    const resultado: string[] = [];
    for (const s of sucursales) if ((await this.permisosDeSucursal(s.id))[permiso]) resultado.push(s.id);
    return resultado;
  }

  /** 400 si la sucursal ya tiene el tope de colaboradores activos de su plan. */
  async validarCupo(_tenantId: string | null | undefined, sucursalId: string | null | undefined, excluirEmpleadoId?: string) {
    const plan = await this.planDeSucursal(sucursalId);
    if (!plan) return;
    const [{ total }] = await this.dataSource.query(
      'SELECT COUNT(*) AS total FROM empleados WHERE sucursal_id = ? AND estatus = 1 AND id <> ?',
      [sucursalId, excluirEmpleadoId ?? ''],
    );
    if (Number(total) >= plan.limite_empleados) {
      throw new BadRequestException(
        `La sucursal ya tiene ${total} colaboradores activos, el tope de su plan ${plan.nombre} (${plan.limite_empleados}). Inactiva a alguien o pide al administrador del sistema cambiar de plan.`,
      );
    }
  }

  /** Lo que ve el panel: permisos de la sucursal activa o, con todas, de la empresa. */
  async permisosContexto(tenantId: string | null | undefined, sucursalId: string | null | undefined, visibles: string[] | null = null) {
    if (sucursalId) {
      const plan = await this.planDeSucursal(sucursalId);
      return { plan: plan && { nombre: plan.nombre, vigente_hasta: plan.vigente_hasta, vencido: plan.vencido, limite_empleados: plan.limite_empleados }, permisos: plan?.permisos ?? todos(true) };
    }
    const permisos = {} as Record<Permiso, boolean>;
    for (const p of PERMISOS) {
      const conPermiso = await this.sucursalesConPermiso(tenantId, p, visibles);
      permisos[p] = conPermiso === null || conPermiso.length > 0;
    }
    return { plan: null, permisos };
  }
}

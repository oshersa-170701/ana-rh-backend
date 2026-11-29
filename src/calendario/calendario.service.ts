import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, DataSource, In, IsNull, LessThanOrEqual, Repository } from 'typeorm';
import { randomUUID } from 'crypto';
import {
  DiaInhabil,
  EmpleadoHorario,
  ExcepcionCalendario,
  TipoExcepcion,
  TipoInhabil,
} from './entities/calendario.entities';
import { DiaResuelto, resolverDia } from './resolver-dia';
import { Empleado } from '../empleados/entities/empleado.entity';
import { Horario } from '../horarios/entities/horario.entity';
import { Usuario } from '../usuarios/entities/usuario.entity';
import { EstatusNomina, Nomina } from '../nominas/entities/nomina.entity';
import type { JwtPayload } from '../auth/auth.types';

const DIAS_MAX_REPOSICION = 30;

function fechaLocal(d = new Date()): string {
  const dd = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${dd(d.getMonth() + 1)}-${dd(d.getDate())}`;
}

function sumarDias(fecha: string, dias: number): string {
  const d = new Date(`${fecha}T12:00:00`);
  d.setDate(d.getDate() + dias);
  return fechaLocal(d);
}

/** n-ésimo lunes (1 = primero) de un mes (0 = enero). */
function enesimoLunes(anio: number, mes: number, n: number): string {
  const d = new Date(anio, mes, 1, 12);
  const desfase = (8 - d.getDay()) % 7; // días hasta el primer lunes
  d.setDate(1 + desfase + (n - 1) * 7);
  return fechaLocal(d);
}

/** Días de descanso obligatorio (art. 74 de la Ley Federal del Trabajo). */
export function festivosOficiales(anio: number): { fecha: string; nombre: string }[] {
  const lista = [
    { fecha: `${anio}-01-01`, nombre: 'Año Nuevo' },
    { fecha: enesimoLunes(anio, 1, 1), nombre: 'Día de la Constitución' },
    { fecha: enesimoLunes(anio, 2, 3), nombre: 'Natalicio de Benito Juárez' },
    { fecha: `${anio}-05-01`, nombre: 'Día del Trabajo' },
    { fecha: `${anio}-09-16`, nombre: 'Día de la Independencia' },
    { fecha: enesimoLunes(anio, 10, 3), nombre: 'Día de la Revolución' },
    { fecha: `${anio}-12-25`, nombre: 'Navidad' },
  ];
  // Transmisión del Poder Ejecutivo Federal: 1 de octubre cada seis años (2024, 2030…)
  if ((anio - 2024) % 6 === 0) {
    lista.push({ fecha: `${anio}-10-01`, nombre: 'Transmisión del Poder Ejecutivo Federal' });
  }
  return lista.sort((a, b) => a.fecha.localeCompare(b.fecha));
}

/** Calendario cargado para un rango: resuelve cualquier (empleado, fecha) sin más consultas. */
export interface ContextoCalendario {
  resolver(empleado: Pick<Empleado, 'id' | 'tenant_id' | 'sucursal_id'>, fecha: string): DiaResuelto;
  /** Empleados que tienen algún horario dentro del rango. */
  empleadosConHorario: Set<string>;
  excepciones: ExcepcionCalendario[];
}

@Injectable()
export class CalendarioService {
  constructor(
    @InjectRepository(EmpleadoHorario)
    private readonly historialRepository: Repository<EmpleadoHorario>,
    @InjectRepository(DiaInhabil)
    private readonly inhabilRepository: Repository<DiaInhabil>,
    @InjectRepository(ExcepcionCalendario)
    private readonly excepcionRepository: Repository<ExcepcionCalendario>,
    @InjectRepository(Empleado)
    private readonly empleadoRepository: Repository<Empleado>,
    @InjectRepository(Horario)
    private readonly horarioRepository: Repository<Horario>,
    private readonly dataSource: DataSource,
  ) {}

  // ── Contexto para resumen, kiosco y nómina ────────────────

  async contexto(
    empleados: Pick<Empleado, 'id' | 'tenant_id' | 'sucursal_id'>[],
    desde: string,
    hasta: string,
  ): Promise<ContextoCalendario> {
    const ids = [...new Set(empleados.map((e) => e.id))];
    const tenants = [...new Set(empleados.map((e) => e.tenant_id).filter(Boolean))] as string[];

    const [historial, inhabiles, excepciones] = await Promise.all([
      ids.length
        ? this.historialRepository
            .createQueryBuilder('eh')
            .leftJoinAndSelect('eh.horario', 'h')
            .where('eh.empleado_id IN (:...ids)', { ids })
            .andWhere('eh.desde <= :hasta', { hasta })
            .andWhere(new Brackets((qb) => qb.where('eh.hasta IS NULL').orWhere('eh.hasta >= :desde', { desde })))
            .getMany()
        : Promise.resolve([] as EmpleadoHorario[]),
      tenants.length
        ? this.inhabilRepository
            .createQueryBuilder('d')
            .where('d.tenant_id IN (:...tenants)', { tenants })
            .andWhere('d.fecha BETWEEN :desde AND :hasta', { desde, hasta })
            .getMany()
        : Promise.resolve([] as DiaInhabil[]),
      ids.length
        ? this.excepcionRepository
            .createQueryBuilder('x')
            .leftJoinAndSelect('x.horario', 'h')
            .where('x.empleado_id IN (:...ids)', { ids })
            .andWhere('x.fecha BETWEEN :desde AND :hasta', { desde, hasta })
            .getMany()
        : Promise.resolve([] as ExcepcionCalendario[]),
    ]);

    const historialPorEmpleado = new Map<string, EmpleadoHorario[]>();
    for (const h of historial) {
      const lista = historialPorEmpleado.get(h.empleado_id) ?? [];
      lista.push(h);
      historialPorEmpleado.set(h.empleado_id, lista);
    }
    const excepcionPorClave = new Map(excepciones.map((x) => [`${x.empleado_id}|${x.fecha}`, x]));

    return {
      empleadosConHorario: new Set(historial.map((h) => h.empleado_id)),
      excepciones,
      resolver: (empleado, fecha) => {
        const vigente =
          (historialPorEmpleado.get(empleado.id) ?? []).find(
            (h) => h.desde <= fecha && (!h.hasta || h.hasta >= fecha),
          )?.horario ?? null;
        // Un inhábil de la sucursal tiene prioridad sobre uno de toda la empresa
        const delDia = inhabiles.filter((d) => d.fecha === fecha && d.tenant_id === empleado.tenant_id);
        const inhabil =
          delDia.find((d) => d.sucursal_id && d.sucursal_id === empleado.sucursal_id) ??
          delDia.find((d) => !d.sucursal_id) ??
          null;
        const excepcion = excepcionPorClave.get(`${empleado.id}|${fecha}`) ?? null;
        return resolverDia({
          fecha,
          horarioVigente: vigente,
          inhabil,
          excepcion,
          horarioExcepcion: excepcion?.horario ?? null,
        });
      },
    };
  }

  /** Día resuelto de un empleado en una fecha (para el kiosco). */
  async resolverUno(empleado: Pick<Empleado, 'id' | 'tenant_id' | 'sucursal_id'>, fecha: string) {
    return (await this.contexto([empleado], fecha, fecha)).resolver(empleado, fecha);
  }

  // ── Historial de horarios ─────────────────────────────────

  historialHorarios(empleadoId: string) {
    return this.historialRepository.find({
      where: { empleado_id: empleadoId },
      relations: { horario: true },
      order: { desde: 'DESC' },
    });
  }

  /**
   * Asigna (o retira, con horario null) el horario de un empleado a partir de
   * `desde`. No altera los días anteriores: la asignación previa se cierra el
   * día anterior y las asignaciones que empezaban en `desde` o después se
   * reemplazan. empleados.horario_id queda con el horario vigente hoy.
   */
  async asignarHorario(empleado: Empleado, horario: Horario | null, desde: string, user: JwtPayload) {
    await this.validarPeriodoAbierto(empleado.tenant_id!, desde, 'cambiar el horario desde');

    await this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(EmpleadoHorario);
      await repo
        .createQueryBuilder()
        .softDelete()
        .where('empleado_id = :id AND desde >= :desde', { id: empleado.id, desde })
        .execute();
      await repo
        .createQueryBuilder()
        .update()
        .set({ hasta: sumarDias(desde, -1) })
        .where('empleado_id = :id AND desde < :desde AND (hasta IS NULL OR hasta >= :desde)', {
          id: empleado.id,
          desde,
        })
        .execute();
      if (horario) {
        await repo.insert({
          id: randomUUID(),
          empleado_id: empleado.id,
          horario_id: horario.id,
          desde,
          hasta: null,
          creado_por: user.sub,
        });
      }

      const hoy = fechaLocal();
      const vigenteHoy = await repo.findOne({
        where: [
          { empleado_id: empleado.id, desde: LessThanOrEqual(hoy), hasta: IsNull() },
        ],
        order: { desde: 'DESC' },
      });
      const vigente =
        vigenteHoy ??
        (await repo
          .createQueryBuilder('eh')
          .where('eh.empleado_id = :id AND eh.desde <= :hoy AND eh.hasta >= :hoy', { id: empleado.id, hoy })
          .getOne());
      await manager.update(Empleado, empleado.id, { horario_id: vigente?.horario_id ?? null });
    });

    return { empleado_id: empleado.id, horario_id: horario?.id ?? null, desde };
  }

  // ── Días inhábiles ────────────────────────────────────────

  listarInhabiles(filtro: { tenant_id?: string; sucursal_id?: string; desde: string; hasta: string }) {
    const qb = this.inhabilRepository
      .createQueryBuilder('d')
      .leftJoinAndSelect('d.sucursal', 's')
      .where('d.fecha BETWEEN :desde AND :hasta', filtro)
      .orderBy('d.fecha', 'ASC');
    if (filtro.tenant_id) qb.andWhere('d.tenant_id = :tenant_id', filtro);
    // La sucursal ve sus días y los de toda la empresa
    if (filtro.sucursal_id) {
      qb.andWhere(new Brackets((b) => b.where('d.sucursal_id IS NULL').orWhere('d.sucursal_id = :sucursal_id', filtro)));
    }
    return qb.getMany();
  }

  async obtenerInhabil(id: string) {
    const dia = await this.inhabilRepository.findOneBy({ id });
    if (!dia) throw new NotFoundException('El día inhábil no existe');
    return dia;
  }

  async crearInhabil(
    datos: { tenant_id: string; sucursal_id: string | null; fecha: string; nombre: string; tipo: TipoInhabil; se_paga: boolean },
    user: JwtPayload,
  ) {
    await this.validarPeriodoAbierto(datos.tenant_id, datos.fecha, 'marcar como inhábil');
    const repetido = await this.inhabilRepository.findOne({
      where: { tenant_id: datos.tenant_id, fecha: datos.fecha, sucursal_id: datos.sucursal_id ?? IsNull() },
    });
    if (repetido) throw new BadRequestException(`El ${datos.fecha} ya está registrado como "${repetido.nombre}"`);
    const dia = this.inhabilRepository.create({ id: randomUUID(), ...datos, nombre: datos.nombre.trim(), creado_por: user.sub });
    return this.inhabilRepository.save(dia);
  }

  /** Carga los festivos oficiales del año para una empresa (omite los ya registrados). */
  async cargarFestivosOficiales(tenantId: string, anio: number, user: JwtPayload) {
    const existentes = await this.inhabilRepository.find({
      where: { tenant_id: tenantId, sucursal_id: IsNull() },
    });
    const fechas = new Set(existentes.map((d) => d.fecha));
    const nuevos = festivosOficiales(anio)
      .filter((f) => !fechas.has(f.fecha))
      .map((f) =>
        this.inhabilRepository.create({
          id: randomUUID(),
          tenant_id: tenantId,
          sucursal_id: null,
          fecha: f.fecha,
          nombre: f.nombre,
          tipo: TipoInhabil.FESTIVO,
          se_paga: true,
          creado_por: user.sub,
        }),
      );
    if (nuevos.length) await this.inhabilRepository.save(nuevos);
    return { agregados: nuevos.length, omitidos: festivosOficiales(anio).length - nuevos.length };
  }

  async eliminarInhabil(dia: DiaInhabil) {
    await this.validarPeriodoAbierto(dia.tenant_id, dia.fecha, 'quitar el inhábil del');
    await this.inhabilRepository.softDelete(dia.id);
    return { eliminado: true };
  }

  // ── Excepciones por empleado ──────────────────────────────

  listarExcepciones(filtro: { empleadoIds: string[]; desde: string; hasta: string }) {
    if (!filtro.empleadoIds.length) return Promise.resolve([]);
    return this.excepcionRepository.find({
      where: { empleado_id: In(filtro.empleadoIds) },
      relations: { horario: true },
      order: { fecha: 'DESC' },
    }).then((lista) => lista.filter((x) => x.fecha >= filtro.desde && x.fecha <= filtro.hasta));
  }

  async obtenerExcepcion(id: string) {
    const x = await this.excepcionRepository.findOneBy({ id });
    if (!x) throw new NotFoundException('La excepción no existe');
    return x;
  }

  async obtenerEmpleado(id: string) {
    const empleado = await this.empleadoRepository.findOneBy({ id });
    if (!empleado) throw new NotFoundException('El colaborador no existe');
    return empleado;
  }

  async crearExcepcion(
    empleado: Empleado,
    datos: {
      fecha: string;
      tipo: TipoExcepcion;
      con_goce?: boolean;
      horario_id?: string | null;
      repone_fecha?: string | null;
      motivo: string;
    },
    user: JwtPayload,
  ) {
    if (!empleado.tenant_id) throw new BadRequestException('El colaborador no tiene empresa asignada');
    await this.validarPeriodoAbierto(empleado.tenant_id, datos.fecha, 'registrar una excepción el');

    const existente = await this.excepcionRepository.findOneBy({ empleado_id: empleado.id, fecha: datos.fecha });
    if (existente) {
      throw new BadRequestException(`El colaborador ya tiene una excepción el ${datos.fecha}; quítala primero`);
    }

    let horario: Horario | null = null;
    if (datos.horario_id) {
      horario = await this.horarioRepository.findOneBy({ id: datos.horario_id });
      if (!horario || horario.sucursal_id !== empleado.sucursal_id) {
        throw new BadRequestException('El horario no existe o es de otra sucursal');
      }
      if (!horario.activo) throw new BadRequestException('El horario está inactivo');
    }

    const conGoce = datos.tipo === TipoExcepcion.DESCANSO ? datos.con_goce ?? true : null;
    if (datos.tipo === TipoExcepcion.TURNO_ESPECIAL && !horario) {
      throw new BadRequestException('Elige el horario del turno especial');
    }
    let reponeFecha: string | null = null;
    if (datos.tipo === TipoExcepcion.REPOSICION) {
      if (!datos.repone_fecha) throw new BadRequestException('Indica la fecha de la falta que se repone');
      if (datos.repone_fecha >= datos.fecha) {
        throw new BadRequestException('La falta que se repone debe ser anterior al día de reposición');
      }
      if (datos.repone_fecha < sumarDias(datos.fecha, -DIAS_MAX_REPOSICION)) {
        throw new BadRequestException(`Solo se pueden reponer faltas de los últimos ${DIAS_MAX_REPOSICION} días`);
      }
      const yaRepuesta = await this.excepcionRepository.findOneBy({
        empleado_id: empleado.id,
        tipo: TipoExcepcion.REPOSICION,
        repone_fecha: datos.repone_fecha,
      });
      if (yaRepuesta) throw new BadRequestException(`La falta del ${datos.repone_fecha} ya tiene una reposición`);
      reponeFecha = datos.repone_fecha;
    }

    // La fecha es única por empleado: si hubo una excepción ese día y se quitó,
    // se reutiliza el registro (la anterior queda en su bitácora de motivo).
    const inactivada = await this.excepcionRepository.findOne({
      where: { empleado_id: empleado.id, fecha: datos.fecha },
      withDeleted: true,
    });
    if (inactivada) await this.excepcionRepository.restore(inactivada.id);

    const x = this.excepcionRepository.create({
      id: inactivada?.id ?? randomUUID(),
      tenant_id: empleado.tenant_id,
      empleado_id: empleado.id,
      fecha: datos.fecha,
      tipo: datos.tipo,
      con_goce: conGoce,
      horario_id: horario?.id ?? null,
      repone_fecha: reponeFecha,
      motivo: datos.motivo.trim(),
      creado_por: user.sub,
      creado_por_nombre: await this.nombreDe(user),
    });
    return this.excepcionRepository.save(x);
  }

  async eliminarExcepcion(x: ExcepcionCalendario) {
    await this.validarPeriodoAbierto(x.tenant_id, x.fecha, 'quitar la excepción del');
    await this.excepcionRepository.softDelete(x.id);
    return { eliminado: true };
  }

  // ── Utilidades ────────────────────────────────────────────

  /** No se cambia el calendario de días que ya están en una nómina timbrada o pagada. */
  async validarPeriodoAbierto(tenantId: string, fecha: string, accion: string) {
    const cerrada = await this.dataSource
      .getRepository(Nomina)
      .createQueryBuilder('n')
      .where('n.tenant_id = :tenantId', { tenantId })
      .andWhere(':fecha BETWEEN n.periodo_inicio AND n.periodo_fin', { fecha })
      .andWhere('n.estatus IN (:...cerradas)', { cerradas: [EstatusNomina.TIMBRADA, EstatusNomina.PAGADA] })
      .getOne();
    if (cerrada) {
      throw new BadRequestException(
        `No se puede ${accion} ${fecha}: pertenece a una nómina ${cerrada.estatus.toLowerCase()} (${cerrada.periodo_inicio} a ${cerrada.periodo_fin})`,
      );
    }
  }

  private async nombreDe(user: JwtPayload): Promise<string | null> {
    if (user.rol === 'superadmin' || user.rol === 'admin_empresa') {
      const u = await this.dataSource.getRepository(Usuario).findOneBy({ id: user.sub });
      const etiqueta = user.rol === 'superadmin' ? 'superadmin' : 'administrador';
      return u ? `${u.nombre || u.user} (${etiqueta})` : etiqueta;
    }
    const e = await this.empleadoRepository.findOneBy({ id: user.sub });
    return e?.nombre_completo ?? null;
  }
}

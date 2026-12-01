import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Not, Repository } from 'typeorm';
import { randomUUID } from 'crypto';
import { CreateNominaDto } from './dto/create-nomina.dto';
import { UpdateNominaDto } from './dto/update-nomina.dto';
import { EstatusNomina, Nomina } from './entities/nomina.entity';
import { NominaDetalle } from 'src/nomina-detalle/entities/nomina-detalle.entity';
import { Empleado } from '../empleados/entities/empleado.entity';
import {
  EstatusIncidencia,
  Incidencia,
  TipoIncidencia,
} from '../incidencias/entities/incidencia.entity';
import { AsistenciasService } from '../asistencias/asistencias.service';
import { DiaAsistencia } from '../asistencias/dto/resumen-asistencias.dto';
import { PlanesService } from '../planes/planes.service';

/** Única transición permitida para cada estatus. */
const SIGUIENTE_ESTATUS: Partial<Record<EstatusNomina, EstatusNomina>> = {
  [EstatusNomina.BORRADOR]: EstatusNomina.TIMBRADA,
  [EstatusNomina.TIMBRADA]: EstatusNomina.PAGADA,
};

const redondear = (n: number) => Math.round(n * 100) / 100;

/**
 * Reglas de cálculo por empleado (a partir del resumen diario del periodo,
 * que ya resolvió cada día con el calendario laboral):
 *  - Días normales trabajados (entrada y salida), incluida la reposición: 1×.
 *  - Vacaciones, festivos/cierres pagados y descansos con goce: 1× sin trabajar.
 *  - Día extra trabajado en su descanso: 2× (art. 73 LFT, servicio prestado).
 *  - Festivo trabajado: 3× (art. 75 LFT: el día pagado más el doble).
 *  - No se pagan: FALTA, PERMISO, descanso sin goce y días SIN SALIDA
 *    (deben corregirse antes de timbrar). Una falta repuesta no se paga, pero
 *    su reposición trabajada sí, así que el efecto neto es como no haber faltado.
 *  - Retardos y salidas anticipadas: solo informativos.
 *  - Horas extra: solo las aprobadas (capturadas o detectadas y aprobadas).
 *    Por semana (lunes a domingo): las primeras 9 al doble y las demás al
 *    triple (arts. 67 y 68 LFT). Hora = salario diario / 8.
 */
const HORAS_DOBLES_POR_SEMANA = 9;

/** Lunes (YYYY-MM-DD) de la semana de una fecha. */
function lunesDe(fecha: string): string {
  const d = new Date(`${fecha}T12:00:00`);
  const dia = d.getDay() === 0 ? 7 : d.getDay();
  d.setDate(d.getDate() - (dia - 1));
  const dos = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
}

/** Reparte horas extra aprobadas en dobles y triples por semana. */
export function repartirHorasExtra(horas: { fecha: string; horas: number }[]) {
  const porSemana = new Map<string, number>();
  for (const h of horas) porSemana.set(lunesDe(h.fecha), (porSemana.get(lunesDe(h.fecha)) ?? 0) + h.horas);
  let dobles = 0;
  let triples = 0;
  for (const total of porSemana.values()) {
    dobles += Math.min(total, HORAS_DOBLES_POR_SEMANA);
    triples += Math.max(0, total - HORAS_DOBLES_POR_SEMANA);
  }
  return { dobles, triples };
}
export function calcularDetalle(empleado: Empleado, dias: DiaAsistencia[]) {
  const trabajado = (d: DiaAsistencia) => !!(d.entrada && d.salida);
  const festivosTrabajados = dias.filter((d) => trabajado(d) && d.es_inhabil).length;
  const diasExtra = dias.filter((d) => trabajado(d) && !d.es_inhabil && d.tipo_dia === 'DIA_EXTRA').length;
  const trabajados = dias.filter((d) => trabajado(d) && !d.es_inhabil && d.tipo_dia !== 'DIA_EXTRA').length;
  const pagadosSinTrabajar = dias.filter((d) => !trabajado(d) && d.pagado_sin_trabajar).length;
  const vacaciones = dias.filter((d) => d.estado === 'VACACIONES').length;
  const permisos = dias.filter((d) => d.estado === 'PERMISO').length;
  const faltas = dias.filter((d) => d.estado === 'FALTA').length;
  const faltasRepuestas = dias.filter((d) => d.estado === 'FALTA_REPUESTA').length;
  const sinSalida = dias.filter((d) => d.estado === 'SIN_SALIDA' || d.estado === 'EN_CURSO').length;
  const conRetardo = dias.filter((d) => (d.minutos_retardo ?? 0) > 0);

  const aprobadas = dias
    .flatMap((d) => (d.incidencias as Incidencia[]).map((i) => ({ i, fecha: d.fecha })))
    .filter(({ i }) => i.tipo === TipoIncidencia.HORA_EXTRA && i.estatus === EstatusIncidencia.APROBADO)
    .map(({ i, fecha }) => ({ fecha: i.fecha ?? fecha, horas: Number(i.cantidad_horas) }));
  const { dobles, triples } = repartirHorasExtra(aprobadas);
  const horasExtra = dobles + triples;
  const porAprobar = dias
    .filter((d) => d.horas_extra_estado === 'POR_APROBAR')
    .reduce((s, d) => s + (d.minutos_extra ?? 0), 0) / 60;
  const conSalidaAnticipada = dias.filter((d) => (d.minutos_salida_anticipada ?? 0) > 0);

  const salarioDiario = Number(empleado.salario_diario) || 0;
  const pagoBase = (trabajados + vacaciones + pagadosSinTrabajar) * salarioDiario;
  const pagoHorasExtra = (dobles * 2 + triples * 3) * (salarioDiario / 8);
  const pagoDiasEspeciales = (diasExtra * 2 + festivosTrabajados * 3) * salarioDiario;

  return {
    dias_asistidos: trabajados,
    dias_vacaciones: vacaciones,
    dias_permiso: permisos,
    dias_pagados_sin_trabajar: pagadosSinTrabajar,
    faltas,
    faltas_repuestas: faltasRepuestas,
    dias_extra: diasExtra,
    festivos_trabajados: festivosTrabajados,
    dias_sin_salida: sinSalida,
    retardos: conRetardo.length,
    minutos_retardo: conRetardo.reduce((s, d) => s + (d.minutos_retardo ?? 0), 0),
    salidas_anticipadas: conSalidaAnticipada.length,
    minutos_salida_anticipada: conSalidaAnticipada.reduce((s, d) => s + (d.minutos_salida_anticipada ?? 0), 0),
    horas_extra: redondear(horasExtra),
    horas_extra_dobles: redondear(dobles),
    horas_extra_triples: redondear(triples),
    horas_extra_por_aprobar: redondear(porAprobar),
    pago_base: redondear(pagoBase),
    pago_horas_extra: redondear(pagoHorasExtra),
    pago_dias_especiales: redondear(pagoDiasEspeciales),
    total_neto: redondear(pagoBase + pagoHorasExtra + pagoDiasEspeciales),
  };
}

@Injectable()
export class NominasService {
  constructor(
    @InjectRepository(Nomina)
    private readonly nominaRepository: Repository<Nomina>,
    private readonly dataSource: DataSource,
    private readonly asistenciasService: AsistenciasService,
    private readonly planes: PlanesService,
  ) {}

  async create(createNominaDto: CreateNominaDto) {
    const { tenant_id, periodo_inicio, periodo_fin } = createNominaDto;

    if (periodo_inicio > periodo_fin) {
      throw new BadRequestException('El inicio del periodo no puede ser posterior al fin.');
    }

    const nominaExistente = await this.nominaRepository.findOne({
      // Una nómina cancelada no impide generar de nuevo el mismo periodo
      where: { tenant_id, periodo_inicio, periodo_fin, estatus: Not(EstatusNomina.CANCELADA) },
    });
    if (nominaExistente) {
      throw new BadRequestException('Ya existe un período de nómina registrado exactamente para estas fechas.');
    }

    const id = randomUUID();
    await this.dataSource.transaction(async (manager) => {
      const nomina = manager.create(Nomina, {
        id,
        tenant_id,
        periodo_inicio,
        periodo_fin,
        estatus: EstatusNomina.BORRADOR,
      });
      await manager.save(nomina);
      await this.generarDetalles(manager, nomina);
    });

    return this.findOne(id);
  }

  /** Vuelve a calcular una nómina en borrador (por ejemplo, tras corregir checadas). */
  async recalcular(id: string) {
    const nomina = await this.findOne(id);
    if (nomina.estatus !== EstatusNomina.BORRADOR) {
      throw new BadRequestException('Solo se puede recalcular una nómina en BORRADOR.');
    }
    await this.dataSource.transaction(async (manager) => {
      await manager.delete(NominaDetalle, { nomina_id: nomina.id });
      await this.generarDetalles(manager, nomina);
    });
    return this.findOne(id);
  }

  /**
   * Calcula y guarda el desglose de cada empleado activo de la empresa cuya
   * sucursal tiene la prenómina en su plan (sin plan = incluida).
   */
  private async generarDetalles(manager: EntityManager, nomina: Nomina) {
    const activos = await manager.find(Empleado, {
      where: { tenant_id: nomina.tenant_id, estatus: true },
    });
    const conNomina = new Map<string, boolean>();
    for (const e of activos) {
      const clave = e.sucursal_id ?? '';
      if (!conNomina.has(clave)) conNomina.set(clave, (await this.planes.permisosDeSucursal(e.sucursal_id)).nomina);
    }
    const empleados = activos.filter((e) => conNomina.get(e.sucursal_id ?? ''));

    const resumen = await this.asistenciasService.resumenDiario(
      { desde: nomina.periodo_inicio, hasta: nomina.periodo_fin, tenant_id: nomina.tenant_id },
      { sinLimiteDeRango: true },
    );
    const diasPorEmpleado = new Map<string, DiaAsistencia[]>();
    for (const dia of resumen.dias) {
      const lista = diasPorEmpleado.get(dia.empleado.id) ?? [];
      lista.push(dia);
      diasPorEmpleado.set(dia.empleado.id, lista);
    }

    const detalles = empleados.map((empleado) =>
      manager.create(NominaDetalle, {
        id: randomUUID(),
        nomina_id: nomina.id,
        empleado_id: empleado.id,
        ...calcularDetalle(empleado, diasPorEmpleado.get(empleado.id) ?? []),
      }),
    );
    if (detalles.length) await manager.save(detalles);
  }

  async findByTenant(tenantId: string) {
    return await this.nominaRepository.find({
      where: { tenant_id: tenantId },
      order: { created_at: 'DESC' },
    });
  }

  async findOne(id: string) {
    const nomina = await this.nominaRepository.findOne({
      where: { id },
      relations: {
        empresa: true,
        detalles: { empleado: true },
      },
    });
    if (!nomina) {
      throw new NotFoundException(`La nómina con ID ${id} no fue encontrada`);
    }
    return nomina;
  }

  async update(id: string, updateNominaDto: UpdateNominaDto) {
    const nomina = await this.findOne(id);
    Object.assign(nomina, updateNominaDto);
    return await this.nominaRepository.save(nomina);
  }

  /** Nunca se borra: la nómina se cancela (BORRADOR o TIMBRADA; una PAGADA no). */
  async remove(id: string) {
    const nomina = await this.findOne(id);
    if (nomina.estatus === EstatusNomina.PAGADA) {
      throw new BadRequestException('Una nómina PAGADA no se puede cancelar.');
    }
    if (nomina.estatus === EstatusNomina.CANCELADA) return nomina;
    nomina.estatus = EstatusNomina.CANCELADA;
    return await this.nominaRepository.save(nomina);
  }

  /** Cierra el periodo paso a paso: BORRADOR → TIMBRADA → PAGADA. */
  async actualizarEstatus(id: string, nuevoEstatus: EstatusNomina) {
    const nomina = await this.nominaRepository.findOne({
      where: { id },
      relations: { detalles: { empleado: true } },
    });
    if (!nomina) {
      throw new NotFoundException(`La nómina con ID ${id} no fue encontrada`);
    }
    if (nomina.estatus === EstatusNomina.PAGADA) {
      throw new BadRequestException('Esta nómina ya ha sido pagada y archivada. No se permiten más modificaciones.');
    }
    if (nomina.estatus === EstatusNomina.CANCELADA) {
      throw new BadRequestException('Esta nómina está cancelada.');
    }
    if (SIGUIENTE_ESTATUS[nomina.estatus] !== nuevoEstatus) {
      throw new BadRequestException(
        `Una nómina ${nomina.estatus} solo puede pasar a ${SIGUIENTE_ESTATUS[nomina.estatus]}.`,
      );
    }
    if (!nomina.detalles || nomina.detalles.length === 0) {
      throw new BadRequestException('No se puede cerrar una nómina que no contiene desgloses de empleados.');
    }
    if (nuevoEstatus === EstatusNomina.TIMBRADA) {
      const pendientes = nomina.detalles.filter((d) => d.dias_sin_salida > 0);
      if (pendientes.length) {
        const nombres = pendientes.map((d) => d.empleado?.nombre_completo ?? d.empleado_id).join(', ');
        throw new BadRequestException(
          `Hay días sin salida por corregir (${nombres}). Corrígelos en Asistencias y recalcula la nómina antes de timbrar.`,
        );
      }
    }

    nomina.estatus = nuevoEstatus;
    return await this.nominaRepository.save(nomina);
  }
}

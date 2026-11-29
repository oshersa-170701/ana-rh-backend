import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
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

/** Única transición permitida para cada estatus. */
const SIGUIENTE_ESTATUS: Partial<Record<EstatusNomina, EstatusNomina>> = {
  [EstatusNomina.BORRADOR]: EstatusNomina.TIMBRADA,
  [EstatusNomina.TIMBRADA]: EstatusNomina.PAGADA,
};

const redondear = (n: number) => Math.round(n * 100) / 100;

/**
 * Reglas de cálculo por empleado (a partir del resumen diario del periodo):
 *  - Días pagados = días con entrada y salida + días de VACACIONES.
 *  - No se pagan: FALTA (automática por horario o incidencia), PERMISO y
 *    días SIN SALIDA (deben corregirse antes de timbrar).
 *  - Retardos: solo informativos, no descuentan.
 *  - Horas extra: incidencias HORA_EXTRA aprobadas, al doble del valor hora
 *    (salario diario / 8).
 */
export function calcularDetalle(empleado: Empleado, dias: DiaAsistencia[]) {
  const trabajados = dias.filter((d) => d.entrada && d.salida).length;
  const vacaciones = dias.filter((d) => d.estado === 'VACACIONES').length;
  const permisos = dias.filter((d) => d.estado === 'PERMISO').length;
  const faltas = dias.filter((d) => d.estado === 'FALTA').length;
  const sinSalida = dias.filter((d) => d.estado === 'SIN_SALIDA' || d.estado === 'EN_CURSO').length;
  const conRetardo = dias.filter((d) => (d.minutos_retardo ?? 0) > 0);

  const horasExtra = dias
    .flatMap((d) => d.incidencias as Incidencia[])
    .filter((i) => i.tipo === TipoIncidencia.HORA_EXTRA && i.estatus === EstatusIncidencia.APROBADO)
    .reduce((suma, i) => suma + Number(i.cantidad_horas), 0);

  const salarioDiario = Number(empleado.salario_diario) || 0;
  const pagoBase = (trabajados + vacaciones) * salarioDiario;
  const pagoHorasExtra = horasExtra * (salarioDiario / 8) * 2;

  return {
    dias_asistidos: trabajados,
    dias_vacaciones: vacaciones,
    dias_permiso: permisos,
    faltas,
    dias_sin_salida: sinSalida,
    retardos: conRetardo.length,
    minutos_retardo: conRetardo.reduce((s, d) => s + (d.minutos_retardo ?? 0), 0),
    horas_extra: redondear(horasExtra),
    pago_base: redondear(pagoBase),
    pago_horas_extra: redondear(pagoHorasExtra),
    total_neto: redondear(pagoBase + pagoHorasExtra),
  };
}

@Injectable()
export class NominasService {
  constructor(
    @InjectRepository(Nomina)
    private readonly nominaRepository: Repository<Nomina>,
    private readonly dataSource: DataSource,
    private readonly asistenciasService: AsistenciasService,
  ) {}

  async create(createNominaDto: CreateNominaDto) {
    const { tenant_id, periodo_inicio, periodo_fin } = createNominaDto;

    if (periodo_inicio > periodo_fin) {
      throw new BadRequestException('El inicio del periodo no puede ser posterior al fin.');
    }

    const nominaExistente = await this.nominaRepository.findOne({
      where: { tenant_id, periodo_inicio, periodo_fin },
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

  /** Calcula y guarda el desglose de cada empleado activo de la empresa. */
  private async generarDetalles(manager: EntityManager, nomina: Nomina) {
    const empleados = await manager.find(Empleado, {
      where: { tenant_id: nomina.tenant_id, estatus: true },
    });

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

  async remove(id: string) {
    const nomina = await this.findOne(id);
    return await this.nominaRepository.remove(nomina);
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

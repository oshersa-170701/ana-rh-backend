import { BadRequestException, Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { AsistenciasService } from './asistencias.service';
import { generarCsv, nombreArchivo } from '../common/csv';
import { ResumenAsistenciasQueryDto } from './dto/resumen-asistencias.dto';
import { Nomina } from '../nominas/entities/nomina.entity';

/** Rango máximo exportable (≈ 3 meses), igual que el resumen. */
const MAX_DIAS = 93;

const EVENTOS: Record<string, string> = {
  ENTRADA: 'Entrada',
  INICIO_ALMUERZO: 'Salida a comer',
  FIN_ALMUERZO: 'Regreso de comer',
  SALIDA: 'Salida',
};

const ESTADOS: Record<string, string> = {
  COMPLETO: 'Completo',
  EN_CURSO: 'En curso',
  SIN_SALIDA: 'Sin salida',
  INCOMPLETO: 'Incompleto',
  FALTA: 'Falta',
  VACACIONES: 'Vacaciones',
  PERMISO: 'Permiso',
  FALTA_REPUESTA: 'Falta repuesta',
  DESCANSO: 'Descanso',
  INHABIL: 'Inhábil',
  SIN_REGISTRO: 'Sin registro',
};

export interface ArchivoCsv {
  nombre: string;
  contenido: string;
}

function validarRango(desde: string, hasta: string) {
  const inicio = new Date(`${desde}T00:00:00`);
  const fin = new Date(`${hasta}T00:00:00`);
  if (Number.isNaN(inicio.getTime()) || Number.isNaN(fin.getTime())) throw new BadRequestException('Fechas inválidas');
  if (inicio > fin) throw new BadRequestException('"desde" no puede ser posterior a "hasta"');
  if ((fin.getTime() - inicio.getTime()) / 86_400_000 > MAX_DIAS) {
    throw new BadRequestException(`El rango máximo para exportar es de ${MAX_DIAS} días`);
  }
}

/**
 * Exportaciones CSV (se abren directo en Excel). Los filtros de empresa y
 * sucursal llegan ya acotados al alcance del usuario por el controller.
 */
@Injectable()
export class ExportacionesService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly asistenciasService: AsistenciasService,
  ) {}

  /** Archivo de eventos: una fila por checada (Escenario 1: descarga manual). */
  async checadas(filtros: ResumenAsistenciasQueryDto): Promise<ArchivoCsv> {
    validarRango(filtros.desde, filtros.hasta);
    const condiciones = ['a.inactivado_at IS NULL', 'a.fecha BETWEEN ? AND ?'];
    const params: unknown[] = [filtros.desde, filtros.hasta];
    if (filtros.tenant_id) { condiciones.push('a.tenant_id = ?'); params.push(filtros.tenant_id); }
    if (filtros.sucursal_id) { condiciones.push('e.sucursal_id = ?'); params.push(filtros.sucursal_id); }
    if (filtros.empleado_id) { condiciones.push('a.empleado_id = ?'); params.push(filtros.empleado_id); }

    const filas: any[] = await this.dataSource.query(
      `SELECT a.fecha, a.hora, a.tipo_evento, a.metodo_validacion, a.capturada_sin_conexion,
              a.motivo_correccion, e.nombre_completo, e.curp, e.puesto,
              s.nombre AS sucursal, em.nombre AS empresa, k.nombre AS kiosco
         FROM asistencias a
         JOIN empleados e ON e.id = a.empleado_id
         LEFT JOIN sucursales s ON s.id = e.sucursal_id
         LEFT JOIN empresas em ON em.id = a.tenant_id
         LEFT JOIN kioscos k ON k.id = a.kiosco_id
        WHERE ${condiciones.join(' AND ')}
        ORDER BY a.fecha, e.nombre_completo, a.hora`,
      params,
    );

    const contenido = generarCsv(
      ['Fecha', 'Hora', 'Evento', 'Colaborador', 'CURP', 'Puesto', 'Empresa', 'Sucursal', 'Método', 'Capturada sin conexión', 'Kiosco', 'Motivo de corrección'],
      filas.map((f) => [
        f.fecha,
        String(f.hora).slice(0, 8),
        EVENTOS[f.tipo_evento] ?? f.tipo_evento,
        f.nombre_completo,
        f.curp,
        f.puesto,
        f.empresa,
        f.sucursal,
        f.metodo_validacion === 'MANUAL' ? 'Manual' : 'Facial',
        Number(f.capturada_sin_conexion) ? 'Sí' : 'No',
        f.kiosco,
        f.motivo_correccion,
      ]),
    );
    return { nombre: nombreArchivo(`Checadas_${filtros.desde}_a_${filtros.hasta}`), contenido };
  }

  /** Resumen diario: una fila por colaborador y día, con horas y estado. */
  async resumen(filtros: ResumenAsistenciasQueryDto): Promise<ArchivoCsv> {
    validarRango(filtros.desde, filtros.hasta);
    const { dias } = await this.asistenciasService.resumenDiario(filtros);
    const horas = (min: number | null) => (min == null ? '' : (min / 60).toFixed(2));

    const contenido = generarCsv(
      [
        'Fecha', 'Colaborador', 'Puesto', 'Sucursal', 'Estado', 'Tipo de día', 'Motivo del día',
        'Entrada', 'Salida a comer', 'Regreso de comer', 'Salida',
        'Minutos de comida', 'Horas trabajadas', 'Minutos de retardo', 'Minutos de salida anticipada',
        'Minutos extra detectados', 'Horas extra', 'Horas extra aprobadas', 'Corregido a mano',
      ],
      dias.map((d) => [
        d.fecha,
        d.empleado.nombre_completo,
        d.empleado.puesto,
        d.empleado.sucursal_nombre,
        ESTADOS[d.estado] ?? d.estado,
        d.tipo_dia,
        d.motivo_dia,
        d.entrada,
        d.inicio_almuerzo,
        d.fin_almuerzo,
        d.salida,
        d.minutos_almuerzo,
        horas(d.minutos_trabajados),
        d.minutos_retardo,
        d.minutos_salida_anticipada,
        d.minutos_extra,
        d.horas_extra_estado === 'POR_APROBAR' ? 'Por aprobar' : d.horas_extra_estado === 'APROBADA' ? 'Aprobadas'
          : d.horas_extra_estado === 'RECHAZADA' ? 'Rechazadas' : '',
        d.horas_extra_aprobadas || '',
        d.corregido ? 'Sí' : 'No',
      ]),
    );
    return { nombre: nombreArchivo(`Asistencia_${filtros.desde}_a_${filtros.hasta}`), contenido };
  }

  prenomina(nomina: Nomina): ArchivoCsv {
    return csvPrenomina(nomina);
  }
}

/** Prenómina: una fila por colaborador con días, incidencias e importes. */
export function csvPrenomina(nomina: Nomina): ArchivoCsv {
  const dinero = (n: unknown) => Number(n ?? 0).toFixed(2);
  const detalles = [...(nomina.detalles ?? [])].sort((a, b) =>
    (a.empleado?.nombre_completo ?? '').localeCompare(b.empleado?.nombre_completo ?? ''),
  );
  const contenido = generarCsv(
    [
      'Colaborador', 'CURP', 'NSS', 'Puesto', 'Salario diario',
      'Días trabajados', 'Vacaciones', 'Pagados sin trabajar', 'Permisos', 'Faltas', 'Faltas repuestas',
      'Días extra (2x)', 'Festivos trabajados (3x)', 'Días sin salida', 'Retardos', 'Minutos de retardo',
      'Salidas anticipadas', 'Minutos de salida anticipada',
      'Horas extra dobles', 'Horas extra triples', 'Horas extra por aprobar (no pagadas)',
      'Pago base', 'Pago horas extra', 'Pago días especiales', 'Total neto',
    ],
    detalles.map((d) => [
      d.empleado?.nombre_completo,
      d.empleado?.curp,
      d.empleado?.nss,
      d.empleado?.puesto,
      dinero(d.empleado?.salario_diario),
      d.dias_asistidos,
      d.dias_vacaciones,
      d.dias_pagados_sin_trabajar,
      d.dias_permiso,
      d.faltas,
      d.faltas_repuestas,
      d.dias_extra,
      d.festivos_trabajados,
      d.dias_sin_salida,
      d.retardos,
      d.minutos_retardo,
      d.salidas_anticipadas,
      d.minutos_salida_anticipada,
      d.horas_extra_dobles,
      d.horas_extra_triples,
      d.horas_extra_por_aprobar,
      dinero(d.pago_base),
      dinero(d.pago_horas_extra),
      dinero(d.pago_dias_especiales),
      dinero(d.total_neto),
    ]),
  );
  const empresa = nomina.empresa?.nombre ?? 'Empresa';
  return {
    nombre: nombreArchivo(`Prenomina_${empresa}_${nomina.periodo_inicio}_a_${nomina.periodo_fin}_${nomina.estatus}`),
    contenido,
  };
}

import { calcularDetalle, repartirHorasExtra } from './nominas.service';
import { Empleado } from '../empleados/entities/empleado.entity';
import { DiaAsistencia, EstadoDia } from '../asistencias/dto/resumen-asistencias.dto';
import { EstatusIncidencia, TipoIncidencia } from '../incidencias/entities/incidencia.entity';

const empleado = { id: 'e1', salario_diario: 400 } as unknown as Empleado;

function dia(estado: EstadoDia, parcial: Partial<DiaAsistencia> = {}): DiaAsistencia {
  const conJornada = estado === 'COMPLETO' || estado === 'INCOMPLETO';
  return {
    fecha: '2026-11-02',
    empleado: {} as DiaAsistencia['empleado'],
    entrada: conJornada || estado === 'SIN_SALIDA' ? '09:00:00' : null,
    inicio_almuerzo: null,
    fin_almuerzo: null,
    salida: conJornada ? '18:00:00' : null,
    minutos_almuerzo: null,
    minutos_trabajados: null,
    horario: null,
    minutos_retardo: null,
    minutos_salida_anticipada: null,
    minutos_extra: null,
    horas_extra_estado: null,
    horas_extra_aprobadas: 0,
    metodo: null,
    eventos: [],
    corregido: false,
    tipo_dia: 'LABORAL',
    motivo_dia: null,
    es_inhabil: false,
    pagado_sin_trabajar: false,
    excepcion: null,
    estado,
    incidencias: [],
    ...parcial,
  };
}

describe('calcularDetalle', () => {
  it('paga días con entrada y salida más vacaciones; no paga faltas, permisos ni días sin salida', () => {
    const r = calcularDetalle(empleado, [
      dia('COMPLETO'),
      dia('COMPLETO'),
      dia('INCOMPLETO'), // tiene entrada y salida aunque la comida quedó abierta
      dia('VACACIONES'),
      dia('FALTA'),
      dia('PERMISO'),
      dia('SIN_SALIDA'),
    ]);
    expect(r.dias_asistidos).toBe(3);
    expect(r.dias_vacaciones).toBe(1);
    expect(r.faltas).toBe(1);
    expect(r.dias_permiso).toBe(1);
    expect(r.dias_sin_salida).toBe(1);
    expect(r.pago_base).toBe(4 * 400);
  });

  it('festivos pagados y descansos con goce se pagan sin trabajar; sin goce no', () => {
    const r = calcularDetalle(empleado, [
      dia('INHABIL', { tipo_dia: 'INHABIL', es_inhabil: true, pagado_sin_trabajar: true }),
      dia('DESCANSO', { tipo_dia: 'DESCANSO_OTORGADO', pagado_sin_trabajar: true }),
      dia('DESCANSO', { tipo_dia: 'DESCANSO_OTORGADO', pagado_sin_trabajar: false }),
    ]);
    expect(r.dias_pagados_sin_trabajar).toBe(2);
    expect(r.pago_base).toBe(800);
  });

  it('día extra trabajado se paga al doble y festivo trabajado al triple', () => {
    const r = calcularDetalle(empleado, [
      dia('COMPLETO', { tipo_dia: 'DIA_EXTRA' }),
      dia('COMPLETO', { tipo_dia: 'DIA_EXTRA', es_inhabil: true }),
    ]);
    expect(r.dias_extra).toBe(1);
    expect(r.festivos_trabajados).toBe(1);
    expect(r.dias_asistidos).toBe(0);
    expect(r.pago_dias_especiales).toBe(2 * 400 + 3 * 400);
    expect(r.total_neto).toBe(5 * 400);
  });

  it('falta repuesta: no se paga la falta, sí la reposición trabajada', () => {
    const r = calcularDetalle(empleado, [
      dia('FALTA_REPUESTA'),
      dia('COMPLETO', { tipo_dia: 'REPOSICION' }),
    ]);
    expect(r.faltas).toBe(0);
    expect(r.faltas_repuestas).toBe(1);
    expect(r.pago_base).toBe(400);
  });

  it('los retardos se reportan pero no descuentan', () => {
    const r = calcularDetalle(empleado, [
      dia('COMPLETO', { minutos_retardo: 25 }),
      dia('COMPLETO', { minutos_retardo: 0 }),
    ]);
    expect(r.retardos).toBe(1);
    expect(r.minutos_retardo).toBe(25);
    expect(r.pago_base).toBe(800);
  });

  it('solo paga horas extra aprobadas, al doble del valor hora', () => {
    const r = calcularDetalle(empleado, [
      dia('COMPLETO', {
        incidencias: [
          { tipo: TipoIncidencia.HORA_EXTRA, estatus: EstatusIncidencia.APROBADO, cantidad_horas: '2.00' },
          { tipo: TipoIncidencia.HORA_EXTRA, estatus: EstatusIncidencia.PENDIENTE, cantidad_horas: '5.00' },
        ],
      }),
    ]);
    expect(r.horas_extra).toBe(2);
    expect(r.pago_horas_extra).toBe(2 * (400 / 8) * 2);
    expect(r.total_neto).toBe(400 + 200);
  });

  it('sin registros no paga nada', () => {
    expect(calcularDetalle(empleado, []).total_neto).toBe(0);
  });

  it('horas extra: las primeras 9 de la semana al doble y el resto al triple', () => {
    const extra = (fecha: string, horas: number) => ({ tipo: TipoIncidencia.HORA_EXTRA, estatus: EstatusIncidencia.APROBADO, cantidad_horas: String(horas), fecha });
    // Semana del lunes 2 al domingo 8 de nov: 6 + 6 = 12 h (9 dobles + 3 triples)
    // Semana siguiente: 2 h (dobles)
    const r = calcularDetalle(empleado, [
      dia('COMPLETO', { fecha: '2026-11-02', incidencias: [extra('2026-11-02', 6)] }),
      dia('COMPLETO', { fecha: '2026-11-08', incidencias: [extra('2026-11-08', 6)] }),
      dia('COMPLETO', { fecha: '2026-11-09', incidencias: [extra('2026-11-09', 2)] }),
    ]);
    expect(r.horas_extra_dobles).toBe(11);
    expect(r.horas_extra_triples).toBe(3);
    expect(r.horas_extra).toBe(14);
    expect(r.pago_horas_extra).toBe((11 * 2 + 3 * 3) * (400 / 8));
  });

  it('las horas extra por aprobar no se pagan; las salidas anticipadas son informativas', () => {
    const r = calcularDetalle(empleado, [
      dia('COMPLETO', { minutos_extra: 90, horas_extra_estado: 'POR_APROBAR' }),
      dia('COMPLETO', { minutos_salida_anticipada: 25 }),
    ]);
    expect(r.horas_extra).toBe(0);
    expect(r.horas_extra_por_aprobar).toBe(1.5);
    expect(r.pago_horas_extra).toBe(0);
    expect(r.salidas_anticipadas).toBe(1);
    expect(r.minutos_salida_anticipada).toBe(25);
    expect(r.total_neto).toBe(2 * 400);
  });

  it('repartirHorasExtra agrupa por semana de lunes a domingo', () => {
    expect(repartirHorasExtra([{ fecha: '2026-11-08', horas: 10 }, { fecha: '2026-11-09', horas: 10 }])).toEqual({ dobles: 18, triples: 2 });
  });
});

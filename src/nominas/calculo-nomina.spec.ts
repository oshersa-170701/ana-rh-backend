import { calcularDetalle } from './nominas.service';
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
    metodo: null,
    eventos: [],
    corregido: false,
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
});

import { Horario } from '../horarios/entities/horario.entity';
import { DiaInhabil, ExcepcionCalendario, TipoExcepcion } from './entities/calendario.entities';

/**
 * Cómo queda un día para un empleado:
 *  - LABORAL            día normal de su horario
 *  - DESCANSO_SEMANAL   su horario no incluye ese día de la semana
 *  - INHABIL            festivo o cierre de la empresa/sucursal
 *  - DESCANSO_OTORGADO  se le dio el día libre (excepción)
 *  - REPOSICION         trabaja para reponer una falta (excepción)
 *  - TURNO_ESPECIAL     trabaja con otro horario (excepción)
 *  - DIA_EXTRA          trabaja un día de descanso o festivo (excepción)
 *  - SIN_HORARIO        no tiene horario vigente: no se esperan checadas
 */
export type TipoDia =
  | 'LABORAL'
  | 'DESCANSO_SEMANAL'
  | 'INHABIL'
  | 'DESCANSO_OTORGADO'
  | 'REPOSICION'
  | 'TURNO_ESPECIAL'
  | 'DIA_EXTRA'
  | 'SIN_HORARIO';

export interface DiaResuelto {
  tipo: TipoDia;
  /** Se espera que trabaje: si no checa, es falta; el kiosco habilita botones. */
  laboral: boolean;
  /** Horario con el que se evalúan horas, retardos y botones ese día. */
  horario: Horario | null;
  /** Se paga aunque no trabaje (inhábil pagado o descanso con goce en día laboral). */
  pagadoSinTrabajar: boolean;
  /** El día cae en un inhábil (aunque una excepción lo vuelva laborable). */
  inhabil: DiaInhabil | null;
  excepcion: ExcepcionCalendario | null;
  /** Texto para el kiosco y el resumen cuando no es laboral. */
  motivo: string | null;
}

/** Día ISO de una fecha 'YYYY-MM-DD': 1 = lunes … 7 = domingo. */
export function diaIso(fecha: string): number {
  const dia = new Date(`${fecha}T12:00:00`).getDay();
  return dia === 0 ? 7 : dia;
}

/**
 * Resuelve el día con esta prioridad:
 *   1. excepción del empleado  2. día inhábil  3. horario vigente  4. sin horario
 * `horarioVigente` es el horario asignado al empleado en esa fecha (historial).
 * `horarioExcepcion` es el horario indicado por la excepción, si trae uno.
 */
export function resolverDia(params: {
  fecha: string;
  horarioVigente: Horario | null;
  inhabil: DiaInhabil | null;
  excepcion: ExcepcionCalendario | null;
  horarioExcepcion?: Horario | null;
}): DiaResuelto {
  const { fecha, horarioVigente, inhabil, excepcion } = params;
  const horarioExcepcion = params.horarioExcepcion ?? null;
  const tocaPorHorario = !!horarioVigente && horarioVigente.dias_laborales.includes(diaIso(fecha));
  const base = { inhabil, excepcion };

  // 1. Excepción del empleado
  if (excepcion) {
    switch (excepcion.tipo) {
      case TipoExcepcion.DESCANSO:
        return {
          ...base,
          tipo: 'DESCANSO_OTORGADO',
          laboral: false,
          horario: horarioVigente,
          // Solo se paga si con goce y el día le tocaba trabajar
          pagadoSinTrabajar: !!excepcion.con_goce && tocaPorHorario && !inhabil,
          motivo: `Día de descanso otorgado${excepcion.con_goce ? ' (con goce)' : ' (sin goce)'}`,
        };
      case TipoExcepcion.TURNO_ESPECIAL:
        return {
          ...base,
          tipo: 'TURNO_ESPECIAL',
          laboral: true,
          horario: horarioExcepcion ?? horarioVigente,
          pagadoSinTrabajar: false,
          motivo: null,
        };
      case TipoExcepcion.REPOSICION:
      case TipoExcepcion.DIA_EXTRA:
        return {
          ...base,
          tipo: excepcion.tipo === TipoExcepcion.REPOSICION ? 'REPOSICION' : 'DIA_EXTRA',
          laboral: true,
          horario: horarioExcepcion ?? horarioVigente,
          pagadoSinTrabajar: false,
          motivo: null,
        };
    }
  }

  // 2. Día inhábil de la empresa o sucursal
  if (inhabil) {
    return {
      ...base,
      tipo: 'INHABIL',
      laboral: false,
      horario: horarioVigente,
      // Se paga solo si es pagado y era un día que le tocaba trabajar
      pagadoSinTrabajar: inhabil.se_paga && tocaPorHorario,
      motivo: `Día inhábil: ${inhabil.nombre}`,
    };
  }

  // 3. Horario vigente
  if (!horarioVigente) {
    return { ...base, tipo: 'SIN_HORARIO', laboral: false, horario: null, pagadoSinTrabajar: false, motivo: null };
  }
  if (!tocaPorHorario) {
    return {
      ...base,
      tipo: 'DESCANSO_SEMANAL',
      laboral: false,
      horario: horarioVigente,
      pagadoSinTrabajar: false,
      motivo: 'Hoy es tu día de descanso',
    };
  }
  return { ...base, tipo: 'LABORAL', laboral: true, horario: horarioVigente, pagadoSinTrabajar: false, motivo: null };
}

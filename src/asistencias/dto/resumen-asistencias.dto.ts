import { IsOptional, IsUUID, Matches } from 'class-validator';
import type { TipoDia } from '../../calendario/resolver-dia';

const FECHA = /^\d{4}-\d{2}-\d{2}$/;

/** Filtros de GET /asistencias/resumen. */
export class ResumenAsistenciasQueryDto {
  @Matches(FECHA, { message: 'desde debe tener formato YYYY-MM-DD' })
  desde!: string;

  @Matches(FECHA, { message: 'hasta debe tener formato YYYY-MM-DD' })
  hasta!: string;

  @IsOptional()
  @IsUUID('all', { message: 'tenant_id debe ser un UUID válido' })
  tenant_id?: string;

  @IsOptional()
  @IsUUID('all', { message: 'sucursal_id debe ser un UUID válido' })
  sucursal_id?: string;

  @IsOptional()
  @IsUUID('all', { message: 'empleado_id debe ser un UUID válido' })
  empleado_id?: string;
}

export type EstadoDia =
  | 'COMPLETO'
  | 'EN_CURSO'
  | 'SIN_SALIDA'
  | 'INCOMPLETO'
  /** Día laboral (según horario) sin ninguna checada, o con incidencia FALTA. */
  | 'FALTA'
  /** Día sin checadas cubierto por una incidencia de vacaciones. */
  | 'VACACIONES'
  /** Día sin checadas cubierto por una incidencia de permiso. */
  | 'PERMISO'
  /** Falta que se repuso trabajando el día de reposición. */
  | 'FALTA_REPUESTA'
  /** Día de descanso otorgado (excepción del calendario). */
  | 'DESCANSO'
  /** Festivo o cierre de la empresa/sucursal. */
  | 'INHABIL'
  | 'SIN_REGISTRO';

export interface DiaAsistencia {
  fecha: string;
  empleado: {
    id: string;
    nombre_completo: string;
    puesto: string | null;
    foto_perfil_url: string | null;
    tenant_id: string | null;
    sucursal_id: string | null;
    sucursal_nombre: string | null;
    /** false = colaborador inactivo (aparece si tiene registros en el rango). */
    estatus: boolean;
  };
  entrada: string | null;
  inicio_almuerzo: string | null;
  fin_almuerzo: string | null;
  salida: string | null;
  minutos_almuerzo: number | null;
  minutos_trabajados: number | null;
  /** Horario asignado actualmente al empleado (no hay historial de cambios). */
  horario: { nombre: string; hora_entrada: string; hora_salida: string } | null;
  /** Minutos tarde respecto a la hora de entrada, si se pasó de la tolerancia. */
  minutos_retardo: number | null;
  /** Minutos antes de la hora de salida, si se pasó de la tolerancia (informativo). */
  minutos_salida_anticipada: number | null;
  /** Minutos después de la hora de salida, si pasan del mínimo del horario. */
  minutos_extra: number | null;
  /** Estado de esas horas extra: se pagan solo las aprobadas. */
  horas_extra_estado: 'POR_APROBAR' | 'APROBADA' | 'RECHAZADA' | null;
  /** Horas extra aprobadas ese día (las que se pagan). */
  horas_extra_aprobadas: number;
  metodo: 'FACIAL' | 'MANUAL' | 'MIXTO' | null;
  /** Checadas individuales del día (para corregirlas). */
  eventos: {
    id: string;
    tipo_evento: string;
    hora: string;
    metodo_validacion: string;
    motivo_correccion: string | null;
  }[];
  /** true si alguna checada del día fue capturada o corregida a mano. */
  corregido: boolean;
  /** Cómo quedó el día en el calendario laboral (ver calendario/resolver-dia.ts). */
  tipo_dia: TipoDia;
  motivo_dia: string | null;
  /** El día es festivo o cierre (aunque se haya trabajado como día extra). */
  es_inhabil: boolean;
  /** Se paga aunque no se trabaje (inhábil pagado o descanso con goce). */
  pagado_sin_trabajar: boolean;
  excepcion: {
    id: string;
    tipo: string;
    con_goce: boolean | null;
    repone_fecha: string | null;
    motivo: string;
  } | null;
  estado: EstadoDia;
  incidencias: unknown[];
}

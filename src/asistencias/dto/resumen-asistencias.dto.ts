import { IsOptional, IsUUID, Matches } from 'class-validator';

const FECHA = /^\d{4}-\d{2}-\d{2}$/;

/** Filtros de GET /asistencias/resumen. */
export class ResumenAsistenciasQueryDto {
  @Matches(FECHA, { message: 'desde debe tener formato YYYY-MM-DD' })
  desde!: string;

  @Matches(FECHA, { message: 'hasta debe tener formato YYYY-MM-DD' })
  hasta!: string;

  @IsOptional()
  @IsUUID('4', { message: 'tenant_id debe ser un UUID válido' })
  tenant_id?: string;

  @IsOptional()
  @IsUUID('4', { message: 'sucursal_id debe ser un UUID válido' })
  sucursal_id?: string;

  @IsOptional()
  @IsUUID('4', { message: 'empleado_id debe ser un UUID válido' })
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
  estado: EstadoDia;
  incidencias: unknown[];
}

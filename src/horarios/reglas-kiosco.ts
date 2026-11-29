import { TipoEvento } from '../asistencias/entities/asistencia.entity';
import { Horario } from './entities/horario.entity';

export interface EstadoBoton {
  habilitado: boolean;
  /** Por qué está deshabilitado (se muestra en el kiosco). */
  motivo?: string;
  /** Hora a partir de la cual se habilita, si aplica ('HH:MM'). */
  desde?: string;
}

export type BotonesKiosco = Record<TipoEvento, EstadoBoton>;

/** Momento actual en hora local del servidor. */
export interface Ahora {
  /** Minutos desde medianoche. */
  minutos: number;
  /** Día ISO: 1 = lunes … 7 = domingo. */
  diaSemana: number;
}

export function ahoraLocal(fecha = new Date()): Ahora {
  const dia = fecha.getDay(); // 0 = domingo
  return {
    minutos: fecha.getHours() * 60 + fecha.getMinutes(),
    diaSemana: dia === 0 ? 7 : dia,
  };
}

/** 'HH:MM(:SS)' → minutos desde medianoche. */
export function horaAMinutos(hora: string): number {
  const [h, m] = hora.split(':').map(Number);
  return h * 60 + m;
}

export function minutosAHora(minutos: number): string {
  const m = ((minutos % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

const NOMBRES: Record<TipoEvento, string> = {
  [TipoEvento.ENTRADA]: 'la entrada',
  [TipoEvento.INICIO_ALMUERZO]: 'la salida a comer',
  [TipoEvento.FIN_ALMUERZO]: 'el regreso de comer',
  [TipoEvento.SALIDA]: 'la salida',
};

/**
 * Decide qué botones del kiosco están habilitados para un empleado.
 *
 * Reglas de secuencia (siempre):
 *  - Cada evento una vez por día; ENTRADA primero; no se retrocede.
 *  - Si salió a comer, debe registrar el regreso antes de la salida.
 *
 * Reglas de horario (si el empleado tiene uno asignado):
 *  - Fuera de los días laborales no se habilita nada.
 *  - ENTRADA: desde (entrada − anticipación) hasta la hora de salida.
 *  - Salida a comer: desde (inicio de comida − anticipación) hasta el fin de comida.
 *    Si el horario no tiene comida, el botón no aplica.
 *  - Regreso de comer: en cuanto se registró la salida a comer.
 *  - SALIDA: desde (salida − anticipación).
 */
export function evaluarBotones(
  horario: Horario | null,
  eventosHoy: TipoEvento[],
  ahora: Ahora,
): BotonesKiosco {
  // Sin calendario: el día es laboral si su horario incluye ese día de la semana
  if (!horario) return evaluarBotonesDia(null, eventosHoy, ahora.minutos);
  const laboral = horario.dias_laborales.includes(ahora.diaSemana);
  return evaluarBotonesDia(
    { laboral, horario, motivo: laboral ? null : 'Hoy no es día laboral en tu horario' },
    eventosHoy,
    ahora.minutos,
  );
}

/** Día ya resuelto por el calendario (festivos, descansos, reposiciones, turnos especiales). */
export interface DiaKiosco {
  laboral: boolean;
  horario: Horario | null;
  motivo: string | null;
}

/**
 * Igual que evaluarBotones, pero con el día resuelto por el calendario laboral:
 *  - dia null (sin horario): solo reglas de secuencia.
 *  - dia no laboral (descanso, festivo, descanso otorgado): ningún botón, con su motivo.
 *  - dia laboral: ventanas del horario de ESE día (turno especial o reposición
 *    incluidos), sin revisar el día de la semana.
 */
export function evaluarBotonesDia(
  dia: DiaKiosco | null,
  eventosHoy: TipoEvento[],
  minutosAhora: number,
): BotonesKiosco {
  const horario = dia?.horario ?? null;
  const ahora = { minutos: minutosAhora };
  const tiene = (e: TipoEvento) => eventosHoy.includes(e);
  const botones = {} as BotonesKiosco;
  const no = (motivo: string, desde?: string): EstadoBoton => ({ habilitado: false, motivo, desde });
  const si: EstadoBoton = { habilitado: true };

  // 1) Secuencia
  const orden = [
    TipoEvento.ENTRADA,
    TipoEvento.INICIO_ALMUERZO,
    TipoEvento.FIN_ALMUERZO,
    TipoEvento.SALIDA,
  ];
  const ultimo = Math.max(-1, ...eventosHoy.map((e) => orden.indexOf(e)));

  for (const evento of orden) {
    if (tiene(evento)) {
      botones[evento] = no(`Ya registraste ${NOMBRES[evento]} hoy`);
    } else if (evento !== TipoEvento.ENTRADA && !tiene(TipoEvento.ENTRADA)) {
      botones[evento] = no('Primero registra tu entrada');
    } else if (orden.indexOf(evento) <= ultimo) {
      botones[evento] = no('Ya registraste un evento posterior');
    } else {
      botones[evento] = si;
    }
  }
  if (!tiene(TipoEvento.INICIO_ALMUERZO) && botones[TipoEvento.FIN_ALMUERZO].habilitado) {
    botones[TipoEvento.FIN_ALMUERZO] = no('Primero registra tu salida a comer');
  }
  if (
    tiene(TipoEvento.INICIO_ALMUERZO) &&
    !tiene(TipoEvento.FIN_ALMUERZO) &&
    botones[TipoEvento.SALIDA].habilitado
  ) {
    botones[TipoEvento.SALIDA] = no('Primero registra tu regreso de comer');
  }

  if (!dia) return botones;

  // 2) Calendario: día no laboral
  if (!dia.laboral) {
    for (const evento of orden) {
      if (botones[evento].habilitado) botones[evento] = no(dia.motivo ?? 'Hoy no es día laboral');
    }
    return botones;
  }
  if (!horario) return botones;

  const entrada = horaAMinutos(horario.hora_entrada);
  const salida = horaAMinutos(horario.hora_salida);
  const anticipacion = horario.anticipacion_min;

  const ventana = (evento: TipoEvento, inicio: number, fin: number | null, cerrado: string) => {
    if (!botones[evento].habilitado) return;
    if (ahora.minutos < inicio) {
      botones[evento] = no(`Disponible a partir de las ${minutosAHora(inicio)}`, minutosAHora(inicio));
    } else if (fin !== null && ahora.minutos >= fin) {
      botones[evento] = no(cerrado);
    }
  };

  ventana(
    TipoEvento.ENTRADA,
    entrada - anticipacion,
    salida,
    'El horario de entrada ya cerró; pide a tu supervisor que lo registre',
  );

  if (horario.hora_inicio_comida && horario.hora_fin_comida) {
    ventana(
      TipoEvento.INICIO_ALMUERZO,
      horaAMinutos(horario.hora_inicio_comida) - anticipacion,
      horaAMinutos(horario.hora_fin_comida),
      'El horario de comida ya terminó',
    );
  } else if (botones[TipoEvento.INICIO_ALMUERZO].habilitado) {
    botones[TipoEvento.INICIO_ALMUERZO] = no('Tu horario no incluye comida');
  }

  ventana(TipoEvento.SALIDA, salida - anticipacion, null, '');

  return botones;
}

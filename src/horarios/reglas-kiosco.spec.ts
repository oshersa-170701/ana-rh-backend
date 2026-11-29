import { TipoEvento } from '../asistencias/entities/asistencia.entity';
import { Horario } from './entities/horario.entity';
import { evaluarBotones, evaluarBotonesDia, horaAMinutos } from './reglas-kiosco';

const { ENTRADA, INICIO_ALMUERZO, FIN_ALMUERZO, SALIDA } = TipoEvento;

/** Lunes a viernes 09:00–18:00, comida 14:00–15:00, tolerancia 10, anticipación 30. */
function horario(parcial: Partial<Horario> = {}): Horario {
  return {
    hora_entrada: '09:00:00',
    hora_salida: '18:00:00',
    hora_inicio_comida: '14:00:00',
    hora_fin_comida: '15:00:00',
    dias_laborales: [1, 2, 3, 4, 5],
    tolerancia_min: 10,
    anticipacion_min: 30,
    ...parcial,
  } as Horario;
}

const lunes = (hora: string) => ({ minutos: horaAMinutos(hora), diaSemana: 1 });
const habilitados = (b: ReturnType<typeof evaluarBotones>) =>
  (Object.keys(b) as TipoEvento[]).filter((e) => b[e].habilitado);

describe('evaluarBotones', () => {
  describe('sin horario (solo secuencia)', () => {
    it('al inicio del día solo permite ENTRADA', () => {
      expect(habilitados(evaluarBotones(null, [], lunes('03:00')))).toEqual([ENTRADA]);
    });

    it('después de ENTRADA permite salir a comer o salir', () => {
      expect(habilitados(evaluarBotones(null, [ENTRADA], lunes('12:00')))).toEqual([
        INICIO_ALMUERZO,
        SALIDA,
      ]);
    });

    it('con la comida abierta solo permite el regreso', () => {
      expect(
        habilitados(evaluarBotones(null, [ENTRADA, INICIO_ALMUERZO], lunes('12:00'))),
      ).toEqual([FIN_ALMUERZO]);
    });

    it('después de SALIDA no permite nada', () => {
      const b = evaluarBotones(null, [ENTRADA, SALIDA], lunes('18:00'));
      expect(habilitados(b)).toEqual([]);
      expect(b[ENTRADA].motivo).toMatch(/Ya registraste/);
    });
  });

  describe('con horario', () => {
    it('ENTRADA se habilita 30 minutos antes de la hora de entrada', () => {
      const antes = evaluarBotones(horario(), [], lunes('08:29'));
      expect(antes[ENTRADA].habilitado).toBe(false);
      expect(antes[ENTRADA].desde).toBe('08:30');
      expect(evaluarBotones(horario(), [], lunes('08:30'))[ENTRADA].habilitado).toBe(true);
    });

    it('ENTRADA tarde sigue permitida hasta la hora de salida', () => {
      expect(evaluarBotones(horario(), [], lunes('11:00'))[ENTRADA].habilitado).toBe(true);
      expect(evaluarBotones(horario(), [], lunes('18:00'))[ENTRADA].habilitado).toBe(false);
    });

    it('salida a comer solo dentro de su ventana', () => {
      expect(evaluarBotones(horario(), [ENTRADA], lunes('13:29'))[INICIO_ALMUERZO].habilitado).toBe(false);
      expect(evaluarBotones(horario(), [ENTRADA], lunes('13:30'))[INICIO_ALMUERZO].habilitado).toBe(true);
      expect(evaluarBotones(horario(), [ENTRADA], lunes('15:00'))[INICIO_ALMUERZO].habilitado).toBe(false);
    });

    it('regreso de comer en cuanto se salió a comer', () => {
      expect(
        evaluarBotones(horario(), [ENTRADA, INICIO_ALMUERZO], lunes('14:05'))[FIN_ALMUERZO].habilitado,
      ).toBe(true);
    });

    it('SALIDA se habilita 30 minutos antes de la hora de salida', () => {
      expect(evaluarBotones(horario(), [ENTRADA], lunes('17:29'))[SALIDA].habilitado).toBe(false);
      expect(evaluarBotones(horario(), [ENTRADA], lunes('17:30'))[SALIDA].habilitado).toBe(true);
    });

    it('sin comida en el horario, el botón de comida no aplica', () => {
      const b = evaluarBotones(
        horario({ hora_inicio_comida: null, hora_fin_comida: null }),
        [ENTRADA],
        lunes('14:00'),
      );
      expect(b[INICIO_ALMUERZO]).toEqual({ habilitado: false, motivo: 'Tu horario no incluye comida' });
    });

    it('día resuelto por el calendario: reposición en sábado sí habilita la entrada', () => {
      const b = evaluarBotonesDia({ laboral: true, horario: horario(), motivo: null }, [], horaAMinutos('09:00'));
      expect(b[ENTRADA].habilitado).toBe(true);
    });

    it('día resuelto por el calendario: festivo bloquea con su motivo', () => {
      const b = evaluarBotonesDia(
        { laboral: false, horario: horario(), motivo: 'Día inhábil: Navidad' },
        [],
        horaAMinutos('09:00'),
      );
      expect(habilitados(b)).toEqual([]);
      expect(b[ENTRADA].motivo).toBe('Día inhábil: Navidad');
    });

    it('en día no laboral no habilita nada', () => {
      const b = evaluarBotones(horario(), [], { minutos: horaAMinutos('09:00'), diaSemana: 6 });
      expect(habilitados(b)).toEqual([]);
      expect(b[ENTRADA].motivo).toBe('Hoy no es día laboral en tu horario');
    });
  });
});

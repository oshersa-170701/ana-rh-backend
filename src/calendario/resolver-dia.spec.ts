import { resolverDia } from './resolver-dia';
import { Horario } from '../horarios/entities/horario.entity';
import { DiaInhabil, ExcepcionCalendario, TipoExcepcion } from './entities/calendario.entities';

const lv = { nombre: 'L-V', hora_entrada: '09:00:00', hora_salida: '18:00:00', dias_laborales: [1, 2, 3, 4, 5] } as Horario;
const especial = { nombre: 'Especial', hora_entrada: '07:00:00', hora_salida: '15:00:00', dias_laborales: [1] } as Horario;
const festivo = { nombre: 'Navidad', se_paga: true } as DiaInhabil;
const exc = (tipo: TipoExcepcion, extra: Partial<ExcepcionCalendario> = {}) =>
  ({ tipo, ...extra }) as ExcepcionCalendario;

// 2026-11-23 es lunes, 2026-11-28 es sábado
const LUNES = '2026-11-23';
const SABADO = '2026-11-28';

describe('resolverDia', () => {
  it('día normal de su horario', () => {
    const d = resolverDia({ fecha: LUNES, horarioVigente: lv, inhabil: null, excepcion: null });
    expect(d).toMatchObject({ tipo: 'LABORAL', laboral: true, horario: lv });
  });

  it('día fuera de sus días laborales es descanso semanal', () => {
    expect(resolverDia({ fecha: SABADO, horarioVigente: lv, inhabil: null, excepcion: null })).toMatchObject({
      tipo: 'DESCANSO_SEMANAL',
      laboral: false,
    });
  });

  it('sin horario no se espera nada', () => {
    expect(resolverDia({ fecha: LUNES, horarioVigente: null, inhabil: null, excepcion: null })).toMatchObject({
      tipo: 'SIN_HORARIO',
      laboral: false,
    });
  });

  it('festivo en día laboral: no se trabaja y se paga', () => {
    expect(resolverDia({ fecha: LUNES, horarioVigente: lv, inhabil: festivo, excepcion: null })).toMatchObject({
      tipo: 'INHABIL',
      laboral: false,
      pagadoSinTrabajar: true,
    });
  });

  it('festivo en su día de descanso no se paga aparte', () => {
    expect(resolverDia({ fecha: SABADO, horarioVigente: lv, inhabil: festivo, excepcion: null }).pagadoSinTrabajar).toBe(false);
  });

  it('descanso otorgado con y sin goce', () => {
    const con = resolverDia({ fecha: LUNES, horarioVigente: lv, inhabil: null, excepcion: exc(TipoExcepcion.DESCANSO, { con_goce: true }) });
    const sin = resolverDia({ fecha: LUNES, horarioVigente: lv, inhabil: null, excepcion: exc(TipoExcepcion.DESCANSO, { con_goce: false }) });
    expect(con).toMatchObject({ tipo: 'DESCANSO_OTORGADO', laboral: false, pagadoSinTrabajar: true });
    expect(sin).toMatchObject({ tipo: 'DESCANSO_OTORGADO', laboral: false, pagadoSinTrabajar: false });
  });

  it('reposición vuelve laborable un sábado con su horario', () => {
    expect(
      resolverDia({ fecha: SABADO, horarioVigente: lv, inhabil: null, excepcion: exc(TipoExcepcion.REPOSICION) }),
    ).toMatchObject({ tipo: 'REPOSICION', laboral: true, horario: lv });
  });

  it('turno especial usa el horario de la excepción', () => {
    expect(
      resolverDia({
        fecha: LUNES,
        horarioVigente: lv,
        inhabil: null,
        excepcion: exc(TipoExcepcion.TURNO_ESPECIAL),
        horarioExcepcion: especial,
      }),
    ).toMatchObject({ tipo: 'TURNO_ESPECIAL', laboral: true, horario: especial });
  });

  it('día extra en festivo: laborable y conserva el dato del festivo', () => {
    const d = resolverDia({ fecha: LUNES, horarioVigente: lv, inhabil: festivo, excepcion: exc(TipoExcepcion.DIA_EXTRA) });
    expect(d).toMatchObject({ tipo: 'DIA_EXTRA', laboral: true, inhabil: festivo });
  });
});

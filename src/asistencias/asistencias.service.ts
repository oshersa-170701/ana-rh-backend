import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Kiosco } from '../kioscos/entities/kiosco.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { CreateAsistenciaDto } from './dto/create-asistencia.dto';
import { UpdateAsistenciaDto } from './dto/update-asistencia.dto';
// 1. ✨ IMPORTACIÓN CORREGIDA: Traemos la Entidad y los dos Enums necesarios
import { Asistencia, TipoEvento, MetodoValidacion } from './entities/asistencia.entity';
import { randomUUID } from 'crypto';

import { CheckAsistenciaDto } from './dto/check-asistencia.dto';
import { Empleado } from 'src/empleados/entities/empleado.entity';
import { EstatusIncidencia, Incidencia, TipoIncidencia } from 'src/incidencias/entities/incidencia.entity';
import { ChecadaSinConexionDto, KioscoAsistenciaDto } from './dto/kiosco-asistencia.dto';
import { ahoraLocal, evaluarBotonesDia, horaAMinutos } from '../horarios/reglas-kiosco';
import { CalendarioService } from '../calendario/calendario.service';
import { DiaResuelto } from '../calendario/resolver-dia';
import { TipoExcepcion } from '../calendario/entities/calendario.entities';
import {
  DiaAsistencia,
  EstadoDia,
  ResumenAsistenciasQueryDto,
} from './dto/resumen-asistencias.dto';

/** Rango máximo que puede pedir el resumen (≈ 3 meses). */
const MAX_DIAS_RESUMEN = 93;

/** Fechas 'YYYY-MM-DD' de desde a hasta, inclusive. */
function* rangoDeFechas(desde: string, hasta: string): Generator<string> {
  const d = new Date(`${desde}T12:00:00`);
  const fin = new Date(`${hasta}T12:00:00`);
  while (d <= fin) {
    yield fechaHoraLocal(d).fecha;
    d.setDate(d.getDate() + 1);
  }
}

/** Día ISO de una fecha: 1 = lunes … 7 = domingo. */
function diaIsoDeFecha(fecha: string): number {
  const dia = new Date(`${fecha}T12:00:00`).getDay();
  return dia === 0 ? 7 : dia;
}

/** 'HH:MM:SS' → minutos desde medianoche. */
function aMinutos(hora: string): number {
  const [h, m, s] = hora.split(':').map(Number);
  return h * 60 + m + (s || 0) / 60;
}

const ORDEN_EVENTOS = [
  TipoEvento.ENTRADA,
  TipoEvento.INICIO_ALMUERZO,
  TipoEvento.FIN_ALMUERZO,
  TipoEvento.SALIDA,
];

/** Fecha (YYYY-MM-DD) y hora (HH:MM:SS) en la zona horaria local del servidor, no en UTC. */
function fechaHoraLocal(ahora = new Date()) {
  const dosDigitos = (n: number) => String(n).padStart(2, '0');
  return {
    fecha: `${ahora.getFullYear()}-${dosDigitos(ahora.getMonth() + 1)}-${dosDigitos(ahora.getDate())}`,
    hora: `${dosDigitos(ahora.getHours())}:${dosDigitos(ahora.getMinutes())}:${dosDigitos(ahora.getSeconds())}`,
  };
}

@Injectable()
export class AsistenciasService {
  constructor(
    @InjectRepository(Asistencia)
    private readonly asistenciaRepository: Repository<Asistencia>,
    @InjectRepository(Empleado)
    private readonly empleadoRepository: Repository<Empleado>,
    @InjectRepository(Incidencia) // 🔥 INYECCIÓN DE ORO
    private readonly incidenciaRepository: Repository<Incidencia>,
    private readonly calendarioService: CalendarioService,
  ) { }

  /** Empleado dueño de una asistencia/incidencia, para validar tenant. */
  async obtenerEmpleado(id: string) {
    const empleado = await this.empleadoRepository.findOneBy({ id });
    if (!empleado) {
      throw new NotFoundException('El colaborador no está registrado en el sistema');
    }
    return empleado;
  }

  /**
   * Estado del día para el kiosco: horario asignado, eventos ya registrados
   * hoy y qué botones están habilitados (con el motivo de los que no).
   */
  async estadoKiosco(empleadoId: string) {
    const empleado = await this.empleadoRepository.findOne({
      where: { id: empleadoId },
      relations: { horario: true },
    });
    if (!empleado) {
      throw new NotFoundException('El colaborador no está registrado en el sistema');
    }

    const { fecha } = fechaHoraLocal();
    const delDia = await this.asistenciaRepository.find({
      where: { empleado_id: empleado.id, fecha },
      order: { hora: 'ASC' },
    });

    // Día resuelto por el calendario: horario vigente, festivo, descanso, reposición…
    const dia = await this.calendarioService.resolverUno(empleado, fecha);
    const horario = dia.horario;
    return {
      fecha,
      tipo_dia: dia.tipo,
      motivo_dia: dia.motivo,
      horario: horario && {
        nombre: horario.nombre,
        hora_entrada: horario.hora_entrada.slice(0, 5),
        hora_salida: horario.hora_salida.slice(0, 5),
        hora_inicio_comida: horario.hora_inicio_comida?.slice(0, 5) ?? null,
        hora_fin_comida: horario.hora_fin_comida?.slice(0, 5) ?? null,
        dias_laborales: horario.dias_laborales,
      },
      registros: delDia.map((a) => ({ tipo_evento: a.tipo_evento, hora: a.hora.slice(0, 5) })),
      botones: evaluarBotonesDia(
        dia.tipo === 'SIN_HORARIO' ? null : dia,
        delDia.map((a) => a.tipo_evento),
        ahoraLocal().minutos,
      ),
    };
  }

  /**
   * Checada del kiosco: el servidor fija fecha/hora locales y valida que los
   * eventos del día vayan en orden (ENTRADA → INICIO_ALMUERZO → FIN_ALMUERZO → SALIDA,
   * permitiendo omitir el almuerzo) y sin duplicados.
   */
  async registrarDesdeKiosco(dto: KioscoAsistenciaDto, kiosco: Kiosco) {
    const empleado = await this.obtenerEmpleado(dto.empleado_id);
    // Una tableta solo registra a personal de su propia sucursal
    if (empleado.sucursal_id !== kiosco.sucursal_id) {
      throw new ForbiddenException('Este colaborador no pertenece a la sucursal de este kiosco');
    }
    if (!empleado.estatus) {
      throw new BadRequestException('El colaborador se encuentra Inactivo en el sistema');
    }
    if (!empleado.tenant_id) {
      throw new BadRequestException('El colaborador no tiene empresa asignada');
    }

    // Reenvío de una checada que ya llegó (la respuesta anterior se perdió)
    if (dto.id_cliente) {
      const previa = await this.asistenciaRepository.findOne({ where: { id_cliente: dto.id_cliente }, withDeleted: true });
      if (previa) return { success: true, evento: previa.tipo_evento, fecha: previa.fecha, hora: previa.hora, duplicada: true };
    }

    const { fecha, hora } = fechaHoraLocal();

    // Mismas reglas que habilitan los botones del kiosco (secuencia + horario)
    const estado = await this.estadoKiosco(empleado.id);
    const boton = estado.botones[dto.tipo_evento];
    if (!boton.habilitado) {
      throw new BadRequestException(boton.motivo ?? 'Este registro no está permitido ahora');
    }

    const nueva = this.asistenciaRepository.create({
      id: randomUUID(),
      tenant_id: empleado.tenant_id,
      empleado_id: empleado.id,
      fecha,
      hora,
      tipo_evento: dto.tipo_evento,
      metodo_validacion: MetodoValidacion.FACIAL,
      score_confianza_ia: dto.score_confianza_ia ?? undefined,
      kiosco_id: kiosco.id,
      id_cliente: dto.id_cliente ?? null,
    });
    await this.asistenciaRepository.save(nueva);

    return { success: true, evento: dto.tipo_evento, fecha, hora };
  }

  /**
   * Aprueba o rechaza las horas extra detectadas de un día (salida después
   * del horario). Solo las aprobadas se pagan en la nómina. No se pueden
   * aprobar más horas de las detectadas ni tocar periodos cerrados.
   */
  async decidirHorasExtra(
    dto: { empleado_id: string; fecha: string; aprobar: boolean; horas?: number; motivo?: string },
    empleado: Empleado,
    user: { sub: string; rol: string },
  ) {
    await this.calendarioService.validarPeriodoAbierto(empleado.tenant_id!, dto.fecha, 'decidir horas extra del');
    const { dias } = await this.resumenDiario(
      { desde: dto.fecha, hasta: dto.fecha, empleado_id: empleado.id } as ResumenAsistenciasQueryDto,
      { sinLimiteDeRango: true },
    );
    const dia = dias.find((d) => d.empleado.id === empleado.id && d.fecha === dto.fecha);
    const minutos = dia?.minutos_extra ?? 0;
    if (!minutos) throw new BadRequestException('No hay tiempo extra detectado ese día');

    const detectadas = Math.round((minutos / 60) * 100) / 100;
    const horas = dto.aprobar ? dto.horas ?? detectadas : 0;
    if (dto.aprobar && horas > detectadas + 0.001) {
      throw new BadRequestException(`Solo se detectaron ${detectadas} h extra ese día`);
    }

    const existente = await this.incidenciaRepository.findOne({
      where: { empleado_id: empleado.id, fecha: dto.fecha, tipo: TipoIncidencia.HORA_EXTRA, origen: 'AUTOMATICA' },
    });
    const incidencia = existente ?? this.incidenciaRepository.create({
      id: randomUUID(),
      tenant_id: empleado.tenant_id!,
      empleado_id: empleado.id,
      tipo: TipoIncidencia.HORA_EXTRA,
      fecha: dto.fecha,
      origen: 'AUTOMATICA',
    });
    incidencia.cantidad_horas = horas;
    incidencia.estatus = dto.aprobar ? EstatusIncidencia.APROBADO : EstatusIncidencia.RECHAZADO;
    incidencia.motivo =
      dto.motivo?.trim() ||
      (dto.aprobar ? `Horas extra detectadas por la checada de salida (${detectadas} h)` : 'Horas extra no autorizadas');
    // Supervisor o administrador (empleados) → aprobado_por; superadmin → aprobado_por_usuario
    incidencia.aprobado_por = user.rol === 'superadmin' ? null : user.sub;
    incidencia.aprobado_por_usuario = user.rol === 'superadmin' ? user.sub : null;
    await this.incidenciaRepository.save(incidencia);
    return { fecha: dto.fecha, estado: dto.aprobar ? 'APROBADA' : 'RECHAZADA', horas, detectadas };
  }

  /**
   * Padrón para trabajar sin internet: personal activo de la sucursal del
   * kiosco con su descriptor facial y cómo le toca el día de hoy (tipo de día
   * y checadas ya registradas). La tableta lo guarda y lo renueva seguido.
   */
  async padronKiosco(kiosco: Kiosco) {
    const empleados = await this.empleadoRepository
      .createQueryBuilder('e')
      .addSelect('e.face_embedding')
      .where('e.sucursal_id = :sucursal AND e.estatus = 1', { sucursal: kiosco.sucursal_id })
      .orderBy('e.nombre_completo', 'ASC')
      .getMany();
    const conRostro = empleados.filter((e) => Array.isArray(e.face_embedding) && e.face_embedding.length === 128);

    const { fecha } = fechaHoraLocal();
    const resolver = (await this.calendarioService.contexto(conRostro, fecha, fecha)).resolver;
    const hoy = conRostro.length
      ? await this.asistenciaRepository.find({
          where: { empleado_id: In(conRostro.map((e) => e.id)), fecha },
          order: { hora: 'ASC' },
        })
      : [];

    return {
      generado_en: new Date().toISOString(),
      fecha,
      empleados: conRostro.map((e) => {
        const dia = resolver(e, fecha);
        return {
          id: e.id,
          nombre: e.nombre_completo,
          puesto: e.puesto ?? '',
          descriptor: e.face_embedding as number[],
          tipo_dia: dia.tipo,
          motivo_dia: dia.motivo ?? null,
          registros: hoy.filter((a) => a.empleado_id === e.id).map((a) => ({ tipo_evento: a.tipo_evento, hora: a.hora.slice(0, 5) })),
        };
      }),
    };
  }

  /**
   * Recibe las checadas que la tableta capturó sin internet. Cada una se
   * valida por separado (sucursal, estatus, secuencia del día, que la hora no
   * sea futura ni demasiado vieja y que el periodo no esté cerrado). Si ya
   * llegó antes (mismo id_cliente) se reporta como duplicada, sin error.
   */
  async sincronizarKiosco(registros: ChecadaSinConexionDto[], kiosco: Kiosco) {
    const DIAS_MAXIMOS = 30;
    const ahora = new Date();
    const limiteFuturo = new Date(ahora.getTime() + 5 * 60_000);
    const limitePasado = new Date(ahora.getTime() - DIAS_MAXIMOS * 86_400_000);

    // En orden cronológico, para que la secuencia del día se valide bien
    const ordenados = [...registros].sort((a, b) => `${a.fecha} ${a.hora}`.localeCompare(`${b.fecha} ${b.hora}`));
    const resultados: { id_cliente: string; estado: 'REGISTRADA' | 'DUPLICADA' | 'RECHAZADA'; motivo?: string }[] = [];

    for (const r of ordenados) {
      const rechazar = (motivo: string) => resultados.push({ id_cliente: r.id_cliente, estado: 'RECHAZADA', motivo });
      try {
        const previa = await this.asistenciaRepository.findOne({ where: { id_cliente: r.id_cliente }, withDeleted: true });
        if (previa) {
          resultados.push({ id_cliente: r.id_cliente, estado: 'DUPLICADA' });
          continue;
        }

        const hora = r.hora.length === 5 ? `${r.hora}:00` : r.hora;
        const momento = new Date(`${r.fecha}T${hora}`);
        if (Number.isNaN(momento.getTime())) { rechazar('Fecha u hora inválida'); continue; }
        if (momento > limiteFuturo) { rechazar('La hora de la tableta está adelantada'); continue; }
        if (momento < limitePasado) { rechazar(`Checada con más de ${DIAS_MAXIMOS} días`); continue; }

        const empleado = await this.empleadoRepository.findOneBy({ id: r.empleado_id });
        if (!empleado || empleado.sucursal_id !== kiosco.sucursal_id) { rechazar('El colaborador no pertenece a esta sucursal'); continue; }
        if (!empleado.estatus) { rechazar('El colaborador está inactivo'); continue; }
        if (!empleado.tenant_id) { rechazar('El colaborador no tiene empresa asignada'); continue; }

        try {
          await this.calendarioService.validarPeriodoAbierto(empleado.tenant_id, r.fecha, 'registrar una checada el');
        } catch (e: any) {
          rechazar(e?.message ?? 'El periodo ya está cerrado');
          continue;
        }

        // Secuencia del día (entrada → comida → regreso → salida) contra lo que ya hay
        const delDia = await this.asistenciaRepository.find({ where: { empleado_id: empleado.id, fecha: r.fecha } });
        const boton = evaluarBotonesDia(null, delDia.map((a) => a.tipo_evento), 0)[r.tipo_evento];
        if (!boton.habilitado) { rechazar(boton.motivo ?? 'No respeta la secuencia del día'); continue; }

        await this.asistenciaRepository.save(
          this.asistenciaRepository.create({
            id: randomUUID(),
            tenant_id: empleado.tenant_id,
            empleado_id: empleado.id,
            fecha: r.fecha,
            hora,
            tipo_evento: r.tipo_evento,
            metodo_validacion: MetodoValidacion.FACIAL,
            score_confianza_ia: r.score_confianza_ia ?? undefined,
            kiosco_id: kiosco.id,
            id_cliente: r.id_cliente,
            capturada_sin_conexion: true,
            sincronizada_at: new Date(),
          }),
        );
        resultados.push({ id_cliente: r.id_cliente, estado: 'REGISTRADA' });
      } catch (e: any) {
        // Choque por id_cliente repetido entre dos envíos simultáneos: ya quedó guardada
        if (e?.code === 'ER_DUP_ENTRY') resultados.push({ id_cliente: r.id_cliente, estado: 'DUPLICADA' });
        else rechazar('Error al guardar la checada');
      }
    }
    return {
      registradas: resultados.filter((x) => x.estado === 'REGISTRADA').length,
      duplicadas: resultados.filter((x) => x.estado === 'DUPLICADA').length,
      rechazadas: resultados.filter((x) => x.estado === 'RECHAZADA').length,
      resultados,
    };
  }

  /**
   * Resumen diario: una fila por empleado por día con sus cuatro marcas,
   * horas trabajadas, estado del día e incidencias. Cada día se resuelve con el
   * calendario laboral (horario vigente en esa fecha, días inhábiles y
   * excepciones). Los filtros de empresa y sucursal ya vienen resueltos (el
   * controller los fuerza para supervisores).
   */
  async resumenDiario(
    filtros: ResumenAsistenciasQueryDto,
    opciones: { sinLimiteDeRango?: boolean } = {},
  ) {
    const { desde, hasta, tenant_id, sucursal_id, empleado_id } = filtros;

    const inicio = new Date(`${desde}T00:00:00`);
    const fin = new Date(`${hasta}T00:00:00`);
    if (Number.isNaN(inicio.getTime()) || Number.isNaN(fin.getTime())) {
      throw new BadRequestException('Fechas inválidas');
    }
    if (inicio > fin) {
      throw new BadRequestException('"desde" no puede ser posterior a "hasta"');
    }
    if (
      !opciones.sinLimiteDeRango &&
      (fin.getTime() - inicio.getTime()) / 86_400_000 + 1 > MAX_DIAS_RESUMEN
    ) {
      throw new BadRequestException(`El rango máximo es de ${MAX_DIAS_RESUMEN} días`);
    }

    const asistenciasQb = this.asistenciaRepository
      .createQueryBuilder('a')
      .innerJoinAndSelect('a.empleado', 'e')
      .leftJoinAndSelect('e.sucursal', 's')
      .where('a.fecha BETWEEN :desde AND :hasta', { desde, hasta });

    const incidenciasQb = this.incidenciaRepository
      .createQueryBuilder('i')
      .innerJoinAndSelect('i.empleado', 'e')
      .leftJoinAndSelect('e.sucursal', 's')
      .leftJoinAndSelect('i.aprobador', 'aprobador')
      .where('i.fecha BETWEEN :desde AND :hasta', { desde, hasta });

    for (const [qb, alias] of [
      [asistenciasQb, 'a'],
      [incidenciasQb, 'i'],
    ] as const) {
      if (tenant_id) qb.andWhere(`${alias}.tenant_id = :tenant_id`, { tenant_id });
      if (sucursal_id) qb.andWhere('e.sucursal_id = :sucursal_id', { sucursal_id });
      if (empleado_id) qb.andWhere(`${alias}.empleado_id = :empleado_id`, { empleado_id });
    }

    // Empleados activos del alcance: sus días laborales sin checadas cuentan como falta
    const activosQb = this.empleadoRepository
      .createQueryBuilder('e')
      .leftJoinAndSelect('e.sucursal', 's')
      .where('e.estatus = :activo', { activo: true });
    if (tenant_id) activosQb.andWhere('e.tenant_id = :tenant_id', { tenant_id });
    if (sucursal_id) activosQb.andWhere('e.sucursal_id = :sucursal_id', { sucursal_id });
    if (empleado_id) activosQb.andWhere('e.id = :empleado_id', { empleado_id });

    const [asistencias, incidencias, activos] = await Promise.all([
      asistenciasQb.orderBy('a.fecha', 'DESC').addOrderBy('a.hora', 'ASC').getMany(),
      incidenciasQb.getMany(),
      activosQb.getMany(),
    ]);

    // Calendario de todos los empleados involucrados en el rango
    const empleadosPorId = new Map<string, Empleado>();
    for (const e of [...activos, ...asistencias.map((a) => a.empleado), ...incidencias.map((i) => i.empleado)]) {
      empleadosPorId.set(e.id, e);
    }
    const calendario = await this.calendarioService.contexto([...empleadosPorId.values()], desde, hasta);

    const ahora = fechaHoraLocal();
    const hoy = ahora.fecha;
    const dias = new Map<string, DiaAsistencia>();
    const resueltos = new Map<string, DiaResuelto>();

    const resolver = (empleado: Empleado, fecha: string) => {
      const clave = `${empleado.id}|${fecha}`;
      let r = resueltos.get(clave);
      if (!r) {
        r = calendario.resolver(empleado, fecha);
        resueltos.set(clave, r);
      }
      return r;
    };

    const obtenerDia = (empleado: Empleado, fecha: string): DiaAsistencia => {
      const clave = `${empleado.id}|${fecha}`;
      let dia = dias.get(clave);
      if (!dia) {
        const r = resolver(empleado, fecha);
        dia = {
          fecha,
          empleado: {
            id: empleado.id,
            nombre_completo: empleado.nombre_completo,
            puesto: empleado.puesto ?? null,
            foto_perfil_url: empleado.foto_perfil_url ?? null,
            tenant_id: empleado.tenant_id,
            sucursal_id: empleado.sucursal_id,
            sucursal_nombre: empleado.sucursal?.nombre ?? null,
            estatus: !!empleado.estatus,
          },
          entrada: null,
          inicio_almuerzo: null,
          fin_almuerzo: null,
          salida: null,
          minutos_almuerzo: null,
          minutos_trabajados: null,
          horario: r.horario
            ? {
                nombre: r.horario.nombre,
                hora_entrada: r.horario.hora_entrada.slice(0, 5),
                hora_salida: r.horario.hora_salida.slice(0, 5),
              }
            : null,
          minutos_retardo: null,
          minutos_salida_anticipada: null,
          minutos_extra: null,
          horas_extra_estado: null,
          horas_extra_aprobadas: 0,
          metodo: null,
          eventos: [],
          corregido: false,
          tipo_dia: r.tipo,
          motivo_dia: r.motivo,
          es_inhabil: !!r.inhabil,
          pagado_sin_trabajar: r.pagadoSinTrabajar,
          excepcion: r.excepcion
            ? {
                id: r.excepcion.id,
                tipo: r.excepcion.tipo,
                con_goce: r.excepcion.con_goce,
                repone_fecha: r.excepcion.repone_fecha,
                motivo: r.excepcion.motivo,
              }
            : null,
          estado: 'SIN_REGISTRO',
          incidencias: [],
        };
        dias.set(clave, dia);
      }
      return dia;
    };

    for (const a of asistencias) {
      const dia = obtenerDia(a.empleado, a.fecha);
      // Las marcas vienen ordenadas por hora: la primera entrada y la última salida mandan.
      switch (a.tipo_evento) {
        case TipoEvento.ENTRADA:
          dia.entrada ??= a.hora;
          break;
        case TipoEvento.INICIO_ALMUERZO:
          dia.inicio_almuerzo ??= a.hora;
          break;
        case TipoEvento.FIN_ALMUERZO:
          dia.fin_almuerzo = a.hora;
          break;
        case TipoEvento.SALIDA:
          dia.salida = a.hora;
          break;
      }
      dia.eventos.push({
        id: a.id,
        tipo_evento: a.tipo_evento,
        hora: a.hora,
        metodo_validacion: a.metodo_validacion,
        motivo_correccion: a.motivo_correccion ?? null,
      });
      if (a.metodo_validacion === MetodoValidacion.MANUAL || a.motivo_correccion) {
        dia.corregido = true;
      }
      const metodo = a.metodo_validacion ?? MetodoValidacion.FACIAL;
      dia.metodo = dia.metodo && dia.metodo !== metodo ? 'MIXTO' : metodo;
    }

    for (const i of incidencias) {
      obtenerDia(i.empleado, i.fecha).incidencias.push(i);
    }

    // Días que el calendario espera o paga aunque no haya registros (desde el alta
    // del empleado y hasta hoy; hoy solo cuenta una vez pasada su hora de salida)
    for (const empleado of activos) {
      const alta = empleado.created_at ? fechaHoraLocal(new Date(empleado.created_at)).fecha : desde;
      for (const fecha of rangoDeFechas(desde, hasta)) {
        if (fecha < alta || fecha > hoy) continue;
        const r = resolver(empleado, fecha);
        if (fecha === hoy && r.horario && ahora.hora < r.horario.hora_salida) continue;
        if (r.laboral || r.pagadoSinTrabajar || r.tipo === 'DESCANSO_OTORGADO') {
          obtenerDia(empleado, fecha);
        }
      }
    }

    for (const dia of dias.values()) {
      const r = resueltos.get(`${dia.empleado.id}|${dia.fecha}`)!;
      if (dia.inicio_almuerzo && dia.fin_almuerzo) {
        const almuerzo = aMinutos(dia.fin_almuerzo) - aMinutos(dia.inicio_almuerzo);
        dia.minutos_almuerzo = almuerzo >= 0 ? Math.round(almuerzo) : null;
      }
      if (dia.entrada && dia.salida) {
        const jornada = aMinutos(dia.salida) - aMinutos(dia.entrada);
        dia.minutos_trabajados =
          jornada >= 0 ? Math.max(0, Math.round(jornada - (dia.minutos_almuerzo ?? 0))) : null;
      }
      dia.estado = this.estadoDelDia(dia, hoy, r);

      // Retardo contra el horario de ESE día (turno especial incluido), solo si era laboral
      if (r.laboral && r.horario && dia.entrada) {
        const tarde = Math.round(aMinutos(dia.entrada) - horaAMinutos(r.horario.hora_entrada));
        dia.minutos_retardo = tarde > r.horario.tolerancia_min ? tarde : 0;
      }

      // Salida anticipada y tiempo extra contra la hora de salida de ESE día.
      // Días extra y festivos trabajados ya se pagan completos aparte.
      if (r.laboral && r.horario && dia.salida && !dia.es_inhabil && dia.tipo_dia !== 'DIA_EXTRA') {
        const diferencia = Math.round(aMinutos(dia.salida) - horaAMinutos(r.horario.hora_salida));
        dia.minutos_salida_anticipada = -diferencia > r.horario.tolerancia_min ? -diferencia : 0;
        dia.minutos_extra = diferencia >= (r.horario.minutos_minimos_extra ?? 30) ? diferencia : 0;
      }

      // Horas extra del día: aprobadas (cualquier origen) y decisión sobre lo detectado
      const extras = (dia.incidencias as Incidencia[]).filter((i) => i.tipo === TipoIncidencia.HORA_EXTRA);
      dia.horas_extra_aprobadas = extras
        .filter((i) => i.estatus === EstatusIncidencia.APROBADO)
        .reduce((s, i) => s + Number(i.cantidad_horas), 0);
      const automatica = extras.find((i) => i.origen === 'AUTOMATICA');
      if (automatica) {
        dia.horas_extra_estado =
          automatica.estatus === EstatusIncidencia.APROBADO ? 'APROBADA'
          : automatica.estatus === EstatusIncidencia.RECHAZADO ? 'RECHAZADA'
          : 'POR_APROBAR';
      } else if ((dia.minutos_extra ?? 0) > 0) {
        dia.horas_extra_estado = 'POR_APROBAR';
      }
    }

    // Faltas repuestas: la reposición (dentro del rango) se trabajó completa
    for (const x of calendario.excepciones) {
      if (x.tipo !== TipoExcepcion.REPOSICION || !x.repone_fecha) continue;
      const reposicion = dias.get(`${x.empleado_id}|${x.fecha}`);
      const falta = dias.get(`${x.empleado_id}|${x.repone_fecha}`);
      if (reposicion?.entrada && reposicion.salida && falta?.estado === 'FALTA') {
        falta.estado = 'FALTA_REPUESTA';
      }
    }

    const filas = [...dias.values()].sort(
      (x, y) =>
        y.fecha.localeCompare(x.fecha) ||
        x.empleado.nombre_completo.localeCompare(y.empleado.nombre_completo),
    );

    const conEntrada = filas.filter((f) => f.entrada);
    const contar = (estado: EstadoDia) => filas.filter((f) => f.estado === estado).length;
    return {
      desde,
      hasta,
      totales: {
        dias_con_asistencia: conEntrada.length,
        dias_completos: contar('COMPLETO'),
        dias_sin_salida: contar('SIN_SALIDA'),
        dias_incompletos: contar('INCOMPLETO'),
        minutos_trabajados: filas.reduce((s, f) => s + (f.minutos_trabajados ?? 0), 0),
        incidencias: incidencias.length,
        retardos: filas.filter((f) => (f.minutos_retardo ?? 0) > 0).length,
        salidas_anticipadas: filas.filter((f) => (f.minutos_salida_anticipada ?? 0) > 0).length,
        horas_extra_por_aprobar:
          Math.round(
            filas
              .filter((f) => f.horas_extra_estado === 'POR_APROBAR')
              .reduce((s, f) => s + (f.minutos_extra ?? 0), 0) / 60 * 100,
          ) / 100,
        faltas: contar('FALTA'),
        faltas_repuestas: contar('FALTA_REPUESTA'),
        dias_vacaciones: contar('VACACIONES'),
        dias_permiso: contar('PERMISO'),
        dias_descanso: contar('DESCANSO'),
        dias_inhabiles: contar('INHABIL'),
        empleados: new Set(conEntrada.map((f) => f.empleado.id)).size,
      },
      dias: filas,
    };
  }

  private estadoDelDia(dia: DiaAsistencia, hoy: string, r: DiaResuelto): EstadoDia {
    const almuerzoAbierto = !!dia.inicio_almuerzo !== !!dia.fin_almuerzo;
    if (!dia.entrada && !dia.salida && !dia.inicio_almuerzo && !dia.fin_almuerzo) {
      const tipos = (dia.incidencias as Incidencia[]).map((i) => i.tipo);
      if (tipos.includes(TipoIncidencia.VACACIONES)) return 'VACACIONES';
      if (tipos.includes(TipoIncidencia.PERMISO)) return 'PERMISO';
      if (tipos.includes(TipoIncidencia.FALTA)) return 'FALTA';
      if (r.tipo === 'DESCANSO_OTORGADO') return 'DESCANSO';
      if (r.tipo === 'INHABIL') return 'INHABIL';
      if (r.laboral) return 'FALTA';
      return 'SIN_REGISTRO';
    }
    if (!dia.entrada) return 'INCOMPLETO';
    if (!dia.salida) return dia.fecha === hoy ? 'EN_CURSO' : 'SIN_SALIDA';
    return almuerzoAbierto ? 'INCOMPLETO' : 'COMPLETO';
  }

  async registrarChecadaAutomatica(checkDto: CheckAsistenciaDto) {
    const { empleado_id, score_confianza_ia } = checkDto;

    // 1. Verificamos que el empleado exista y esté activo
    const empleado = await this.empleadoRepository.findOneBy({ id: empleado_id });
    if (!empleado) {
      throw new NotFoundException(`El colaborador no está registrado en el sistema`);
    }
    if (empleado.estatus === false) {
      throw new BadRequestException(`El colaborador se encuentra Inactivo en el sistema`);
    }

    // 2. Calculamos Fecha y Hora actual del servidor local
    const ahora = new Date();
    const { fecha: fechaHoy } = fechaHoraLocal(ahora);
    const horaActual = ahora.toTimeString().split(' ')[0];

    // 3. Consultamos cuántas asistencias lleva este empleado el día de hoy
    const asistenciasHoy = await this.asistenciaRepository.find({
      where: { empleado_id, fecha: fechaHoy },
      order: { created_at: 'ASC' }
    });

    const cantidadChecadas = asistenciasHoy.length;
    let siguienteEvento: TipoEvento;

    // 4. Inteligencia de Estados
    switch (cantidadChecadas) {
      case 0:
        siguienteEvento = TipoEvento.ENTRADA;
        break;
      case 1:
        siguienteEvento = TipoEvento.INICIO_ALMUERZO;
        break;
      case 2:
        siguienteEvento = TipoEvento.FIN_ALMUERZO;
        break;
      case 3:
        siguienteEvento = TipoEvento.SALIDA;
        break;
      default:
        throw new BadRequestException(`El colaborador ya completó todas sus asistencias establecidas para el día de hoy.`);
    }

    // 5. ✨ CORRECCIÓN DE OVERLOAD: Cambiamos '|| null' por el operador '?? undefined' 
    // para cumplir de forma estricta con el tipo DeepPartial de TypeORM
    const nuevaAsistencia = this.asistenciaRepository.create({
      id: randomUUID(),
      tenant_id: empleado.tenant_id!,
      empleado_id: empleado.id,
      fecha: fechaHoy,
      tipo_evento: siguienteEvento,
      hora: horaActual,
      metodo_validacion: MetodoValidacion.FACIAL,
      score_confianza_ia: score_confianza_ia ?? undefined
    });

    const guardado = await this.asistenciaRepository.save(nuevaAsistencia);

    return {
      success: true,
      evento: siguienteEvento,
      hora: horaActual,
      nombre_empleado: empleado.nombre_completo,
      puesto: empleado.puesto,
      mensaje: this.obtenerMensajePersonalizado(siguienteEvento, empleado.nombre_completo)
    };
  }

  private obtenerMensajePersonalizado(evento: TipoEvento, nombre: string): string {
    const primerNombre = nombre.split(' ')[0];
    switch (evento) {
      case TipoEvento.ENTRADA: return `¡Excelente jornada laboral, bienvenido ${primerNombre}! 👋`;
      case TipoEvento.INICIO_ALMUERZO: return `¡Buen provecho ${primerNombre}, disfruta tu almuerzo! 🍔`;
      case TipoEvento.FIN_ALMUERZO: return `¡Bienvenido de vuelta ${primerNombre}, éxito en el cierre de turno! ✨`;
      case TipoEvento.SALIDA: return `¡Excelente trabajo hoy ${primerNombre}, que tengas un feliz descanso! 🏠`;
      default: return `Registro procesado correctamente.`;
    }
  }

  async create(createAsistenciaDto: CreateAsistenciaDto) {
    const nuevaAsistencia = this.asistenciaRepository.create({
      id: randomUUID(),
      ...createAsistenciaDto,
    });
    return await this.asistenciaRepository.save(nuevaAsistencia);
  }

  async findAll() {
    return await this.asistenciaRepository.find();
  }

  async findOne(id: string) {
    const asistencia = await this.asistenciaRepository.findOneBy({ id });
    if (!asistencia) {
      throw new NotFoundException(`La asistencia con ID ${id} no fue encontrada`);
    }
    return asistencia;
  }

  async update(id: string, updateAsistenciaDto: UpdateAsistenciaDto) {
    const asistencia = await this.findOne(id);
    Object.assign(asistencia, updateAsistenciaDto);
    return await this.asistenciaRepository.save(asistencia);
  }

  async remove(id: string) {
    const asistencia = await this.findOne(id);
    // Nunca se borra: se inactiva
    return await this.asistenciaRepository.softRemove(asistencia);
  }
async findBySucursal(tenant_id: string, sucursal_id: string) {
    // 1. Traemos las asistencias ordinarias de la sucursal
    const asistencias = await this.asistenciaRepository.find({
      where: {
        tenant_id,
        empleado: { sucursal_id } 
      },
      relations: {
        empleado: true 
      },
      order: {
        fecha: 'DESC',
        hora: 'DESC'
      }
    });

    // 🚀 2. ASIGNACIÓN REFORZADA CON ACUMULADOR DE HORAS EXTRA
    const asistenciasConIncidencias = await Promise.all(
      asistencias.map(async (asistencia) => {
        const incidenciasDelDia = await this.incidenciaRepository.find({
          where: {
            empleado_id: asistencia.empleado_id,
            fecha: asistencia.fecha
          },
          relations: {
            aprobador: true
          }
        });

        if (incidenciasDelDia.length === 0) {
          return { ...asistencia, incidencia: null };
        }

        let incidenciaAsignada: any = null;

        // 🧠 DISTRIBUCIÓN POR EVENTO LÓGICO CON FUSIÓN DE DATOS
        if (asistencia.tipo_evento === TipoEvento.ENTRADA) {
          incidenciaAsignada = incidenciasDelDia.find(i => i.tipo === 'FALTA' || i.tipo === 'RETARDO');
        } 
        else if (asistencia.tipo_evento === TipoEvento.INICIO_ALMUERZO) {
          incidenciaAsignada = incidenciasDelDia.find(i => i.tipo === 'PERMISO' || i.tipo === 'VACACIONES');
        } 
        else if (asistencia.tipo_evento === TipoEvento.SALIDA) {
          // 🔥 BLOQUE DE FUSIÓN: Filtramos TODAS las horas extra de este empleado hoy
          const horasExtraDelDia = incidenciasDelDia.filter(i => i.tipo === 'HORA_EXTRA');

          if (horasExtraDelDia.length > 0) {
            // Sumamos las cantidades de horas de forma limpia (casteando a Number por el tipo decimal)
            const totalHoras = horasExtraDelDia.reduce((sum, i) => sum + Number(i.cantidad_horas), 0);
            
            // Unimos las justificaciones de cada bloque para que no se pierda nada en la auditoría
            const motivosUnidos = horasExtraDelDia.map((i, index) => `[Bloque ${index + 1}]: ${i.motivo}`).join(' | ');

            // Estructuramos un único objeto combinado que mantenga los datos del aprobador
            incidenciaAsignada = {
              ...horasExtraDelDia[0], // Copia la estructura base (id, tipo, fecha, etc.)
              cantidad_horas: totalHoras, // ⏱️ Horas acumuladas totales
              motivo: motivosUnidos, // 📝 Justificaciones fusionadas
            };
          }
        }

        return {
          ...asistencia,
          incidencia: incidenciaAsignada || null
        };
      })
    );

    return asistenciasConIncidencias;
  }
}
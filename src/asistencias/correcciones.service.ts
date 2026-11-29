import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, DataSource, EntityManager, Repository } from 'typeorm';
import { randomUUID } from 'crypto';

import { Asistencia, MetodoValidacion, TipoEvento } from './entities/asistencia.entity';
import { AccionCorreccion, CorreccionAsistencia } from './entities/correccion-asistencia.entity';
import { CrearCorreccionDto, EditarCorreccionDto, EliminarCorreccionDto } from './dto/correccion.dto';
import { Empleado } from '../empleados/entities/empleado.entity';
import { Usuario } from '../usuarios/entities/usuario.entity';
import { EstatusNomina, Nomina } from '../nominas/entities/nomina.entity';
import type { JwtPayload } from '../auth/auth.types';

const ORDEN: TipoEvento[] = [
  TipoEvento.ENTRADA,
  TipoEvento.INICIO_ALMUERZO,
  TipoEvento.FIN_ALMUERZO,
  TipoEvento.SALIDA,
];

const NOMBRE_EVENTO: Record<TipoEvento, string> = {
  [TipoEvento.ENTRADA]: 'la entrada',
  [TipoEvento.INICIO_ALMUERZO]: 'la salida a comer',
  [TipoEvento.FIN_ALMUERZO]: 'el regreso de comer',
  [TipoEvento.SALIDA]: 'la salida',
};

function normalizarHora(hora: string): string {
  return hora.length === 5 ? `${hora}:00` : hora;
}

function hoyLocal(): { fecha: string; hora: string } {
  const d = new Date();
  const dd = (n: number) => String(n).padStart(2, '0');
  return {
    fecha: `${d.getFullYear()}-${dd(d.getMonth() + 1)}-${dd(d.getDate())}`,
    hora: `${dd(d.getHours())}:${dd(d.getMinutes())}:${dd(d.getSeconds())}`,
  };
}

/**
 * Correcciones manuales de asistencia hechas por un supervisor o superadmin.
 * Cada cambio se guarda junto con su registro en la bitácora dentro de una
 * misma transacción. El alcance (empresa/sucursal) lo valida el controller.
 */
@Injectable()
export class CorreccionesService {
  constructor(
    @InjectRepository(Asistencia)
    private readonly asistenciaRepository: Repository<Asistencia>,
    @InjectRepository(CorreccionAsistencia)
    private readonly bitacoraRepository: Repository<CorreccionAsistencia>,
    @InjectRepository(Empleado)
    private readonly empleadoRepository: Repository<Empleado>,
    private readonly dataSource: DataSource,
  ) {}

  async obtenerEmpleado(id: string) {
    const empleado = await this.empleadoRepository.findOneBy({ id });
    if (!empleado) throw new NotFoundException('El colaborador no existe');
    return empleado;
  }

  async obtenerAsistencia(id: string) {
    const asistencia = await this.asistenciaRepository.findOne({
      where: { id },
      relations: { empleado: true },
    });
    if (!asistencia) throw new NotFoundException('La checada no existe');
    return asistencia;
  }

  async crear(dto: CrearCorreccionDto, empleado: Empleado, user: JwtPayload) {
    if (!empleado.tenant_id) {
      throw new BadRequestException('El colaborador no tiene empresa asignada');
    }
    const hora = normalizarHora(dto.hora);
    this.validarNoFuturo(dto.fecha, hora);
    await this.validarPeriodoAbierto(empleado.tenant_id, dto.fecha);
    const nombre = await this.nombreDe(user);

    return this.dataSource.transaction(async (manager) => {
      const delDia = await this.eventosDelDia(manager, empleado.id, dto.fecha);
      if (delDia.some((a) => a.tipo_evento === dto.tipo_evento)) {
        throw new BadRequestException(
          `Ya existe ${NOMBRE_EVENTO[dto.tipo_evento]} ese día; corrige su hora en lugar de agregar otra`,
        );
      }
      this.validarOrden([...delDia.map((a) => ({ tipo: a.tipo_evento, hora: a.hora })), { tipo: dto.tipo_evento, hora }]);

      const asistencia = manager.create(Asistencia, {
        id: randomUUID(),
        tenant_id: empleado.tenant_id!,
        empleado_id: empleado.id,
        fecha: dto.fecha,
        tipo_evento: dto.tipo_evento,
        hora,
        metodo_validacion: MetodoValidacion.MANUAL,
        registrado_por: user.sub,
        motivo_correccion: dto.motivo.trim(),
      });
      await manager.save(asistencia);
      await this.registrar(manager, asistencia, AccionCorreccion.CREAR, null, hora, dto.motivo, user, nombre);
      return asistencia;
    });
  }

  async editar(asistencia: Asistencia, dto: EditarCorreccionDto, user: JwtPayload) {
    const hora = normalizarHora(dto.hora);
    if (hora === asistencia.hora) {
      throw new BadRequestException('La hora es la misma que la registrada');
    }
    this.validarNoFuturo(asistencia.fecha, hora);
    await this.validarPeriodoAbierto(asistencia.tenant_id, asistencia.fecha);
    const nombre = await this.nombreDe(user);

    return this.dataSource.transaction(async (manager) => {
      const delDia = await this.eventosDelDia(manager, asistencia.empleado_id, asistencia.fecha);
      this.validarOrden(
        delDia.map((a) => ({ tipo: a.tipo_evento, hora: a.id === asistencia.id ? hora : a.hora })),
      );

      const anterior = asistencia.hora;
      await manager.update(Asistencia, asistencia.id, {
        hora,
        metodo_validacion: MetodoValidacion.MANUAL,
        registrado_por: user.sub,
        motivo_correccion: dto.motivo.trim(),
      });
      await this.registrar(manager, asistencia, AccionCorreccion.EDITAR, anterior, hora, dto.motivo, user, nombre);
      return { ...asistencia, hora, metodo_validacion: MetodoValidacion.MANUAL };
    });
  }

  async eliminar(asistencia: Asistencia, dto: EliminarCorreccionDto, user: JwtPayload) {
    await this.validarPeriodoAbierto(asistencia.tenant_id, asistencia.fecha);
    const nombre = await this.nombreDe(user);

    return this.dataSource.transaction(async (manager) => {
      // La checada se inactiva (queda en la base) y la bitácora guarda el motivo
      await manager.softDelete(Asistencia, asistencia.id);
      await this.registrar(manager, asistencia, AccionCorreccion.ELIMINAR, asistencia.hora, null, dto.motivo, user, nombre);
      return { eliminado: true };
    });
  }

  /** Bitácora de un empleado en un rango de fechas (más reciente primero). */
  async historial(empleadoId: string, desde: string, hasta: string) {
    return this.bitacoraRepository.find({
      where: { empleado_id: empleadoId, fecha: Between(desde, hasta) },
      order: { created_at: 'DESC' },
    });
  }

  // ── Reglas ───────────────────────────────────────────────

  private validarNoFuturo(fecha: string, hora: string) {
    const hoy = hoyLocal();
    if (fecha > hoy.fecha || (fecha === hoy.fecha && hora > hoy.hora)) {
      throw new BadRequestException('No se pueden registrar checadas en el futuro');
    }
  }

  /** No se corrige un día que ya forma parte de una nómina timbrada o pagada. */
  private async validarPeriodoAbierto(tenantId: string, fecha: string) {
    const cerrada = await this.dataSource
      .getRepository(Nomina)
      .createQueryBuilder('n')
      .where('n.tenant_id = :tenantId', { tenantId })
      .andWhere(':fecha BETWEEN n.periodo_inicio AND n.periodo_fin', { fecha })
      .andWhere('n.estatus IN (:...cerradas)', { cerradas: [EstatusNomina.TIMBRADA, EstatusNomina.PAGADA] })
      .getOne();
    if (cerrada) {
      throw new BadRequestException(
        `El ${fecha} pertenece a una nómina ${cerrada.estatus.toLowerCase()} (${cerrada.periodo_inicio} a ${cerrada.periodo_fin}); ya no se puede corregir`,
      );
    }
  }

  /** Las horas deben respetar ENTRADA < salida a comer < regreso < SALIDA. */
  private validarOrden(eventos: { tipo: TipoEvento; hora: string }[]) {
    const ordenados = [...eventos].sort((a, b) => ORDEN.indexOf(a.tipo) - ORDEN.indexOf(b.tipo));
    for (let i = 1; i < ordenados.length; i++) {
      const previo = ordenados[i - 1];
      const actual = ordenados[i];
      if (actual.hora <= previo.hora) {
        throw new BadRequestException(
          `La hora de ${NOMBRE_EVENTO[actual.tipo]} (${actual.hora.slice(0, 5)}) debe ser posterior a la de ${NOMBRE_EVENTO[previo.tipo]} (${previo.hora.slice(0, 5)})`,
        );
      }
    }
  }

  private eventosDelDia(manager: EntityManager, empleadoId: string, fecha: string) {
    return manager.find(Asistencia, { where: { empleado_id: empleadoId, fecha } });
  }

  private async nombreDe(user: JwtPayload): Promise<string | null> {
    if (user.rol === 'superadmin' || user.rol === 'admin_empresa') {
      const u = await this.dataSource.getRepository(Usuario).findOneBy({ id: user.sub });
      const etiqueta = user.rol === 'superadmin' ? 'superadmin' : 'administrador';
      return u ? `${u.nombre || u.user} (${etiqueta})` : etiqueta;
    }
    const e = await this.empleadoRepository.findOneBy({ id: user.sub });
    return e?.nombre_completo ?? null;
  }

  private registrar(
    manager: EntityManager,
    asistencia: Pick<Asistencia, 'id' | 'tenant_id' | 'empleado_id' | 'fecha' | 'tipo_evento'>,
    accion: AccionCorreccion,
    horaAnterior: string | null,
    horaNueva: string | null,
    motivo: string,
    user: JwtPayload,
    nombre: string | null,
  ) {
    return manager.insert(CorreccionAsistencia, {
      id: randomUUID(),
      tenant_id: asistencia.tenant_id,
      empleado_id: asistencia.empleado_id,
      asistencia_id: asistencia.id,
      fecha: asistencia.fecha,
      tipo_evento: asistencia.tipo_evento,
      accion,
      hora_anterior: horaAnterior,
      hora_nueva: horaNueva,
      motivo: motivo.trim(),
      realizado_por: user.sub,
      realizado_por_rol: user.rol,
      realizado_por_nombre: nombre,
    });
  }
}

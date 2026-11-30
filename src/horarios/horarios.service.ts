import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Repository } from 'typeorm';
import { randomUUID } from 'crypto';
import { Horario } from './entities/horario.entity';
import { CreateHorarioDto, UpdateHorarioDto } from './dto/horario.dto';
import { Empleado } from '../empleados/entities/empleado.entity';
import { Sucursale } from '../sucursales/entities/sucursales.entity';
import { horaAMinutos } from './reglas-kiosco';

/** 'HH:MM' → 'HH:MM:00' */
function normalizarHora(hora: string | null | undefined): string | null {
  if (!hora) return null;
  return hora.length === 5 ? `${hora}:00` : hora;
}

@Injectable()
export class HorariosService {
  constructor(
    @InjectRepository(Horario)
    private readonly horarioRepository: Repository<Horario>,
    @InjectRepository(Empleado)
    private readonly empleadoRepository: Repository<Empleado>,
    @InjectRepository(Sucursale)
    private readonly sucursalRepository: Repository<Sucursale>,
  ) {}

  async listar(filtro: FindOptionsWhere<Horario>) {
    const horarios = await this.horarioRepository.find({
      where: filtro,
      relations: { sucursal: true, empresa: true },
      order: { nombre: 'ASC' },
    });

    // Cuántos empleados tiene asignado cada horario
    const conteos = horarios.length
      ? await this.empleadoRepository
          .createQueryBuilder('e')
          .select('e.horario_id', 'horario_id')
          .addSelect('COUNT(*)', 'total')
          .where('e.horario_id IN (:...ids)', { ids: horarios.map((h) => h.id) })
          .groupBy('e.horario_id')
          .getRawMany<{ horario_id: string; total: string }>()
      : [];
    const porHorario = new Map(conteos.map((c) => [c.horario_id, Number(c.total)]));

    return horarios.map((h) => ({ ...h, empleados_asignados: porHorario.get(h.id) ?? 0 }));
  }

  async obtener(id: string) {
    const horario = await this.horarioRepository.findOneBy({ id });
    if (!horario) throw new NotFoundException('El horario no existe');
    return horario;
  }

  async obtenerSucursal(id: string) {
    const sucursal = await this.sucursalRepository.findOneBy({ id });
    if (!sucursal) throw new NotFoundException('La sucursal no existe');
    return sucursal;
  }

  async obtenerEmpleado(id: string) {
    const empleado = await this.empleadoRepository.findOneBy({ id });
    if (!empleado) throw new NotFoundException('El empleado no existe');
    return empleado;
  }

  async crear(dto: CreateHorarioDto, sucursal: Sucursale) {
    const horario = this.horarioRepository.create({
      id: randomUUID(),
      tenant_id: sucursal.tenant_id,
      sucursal_id: sucursal.id,
      ...this.normalizar(dto),
    });
    this.validarHoras(horario);
    return this.horarioRepository.save(horario);
  }

  async actualizar(horario: Horario, dto: UpdateHorarioDto) {
    const { sucursal_id, ...cambios } = dto; // la sucursal de un horario no se cambia
    Object.assign(horario, this.normalizar(cambios));
    this.validarHoras(horario);
    return this.horarioRepository.save(horario);
  }

  /**
   * Nunca se borra: se inactiva. No se permite mientras alguien lo tenga
   * asignado hoy o a futuro (el historial pasado se conserva).
   */
  async cambiarEstado(horario: Horario, activo: boolean) {
    if (!activo) {
      const [{ total }] = await this.horarioRepository.manager.query(
        `SELECT COUNT(DISTINCT empleado_id) AS total FROM empleado_horarios
         WHERE horario_id = ? AND inactivado_at IS NULL AND (hasta IS NULL OR hasta >= CURDATE())`,
        [horario.id],
      );
      if (Number(total) > 0) {
        throw new BadRequestException(
          `El horario está asignado a ${total} colaborador(es). Asígnales otro horario antes de inactivarlo.`,
        );
      }
    }
    horario.activo = activo;
    return this.horarioRepository.save(horario);
  }

  private normalizar<T extends Partial<CreateHorarioDto>>(dto: T) {
    const datos: Partial<Horario> = {};
    if (dto.nombre !== undefined) datos.nombre = dto.nombre.trim();
    if (dto.hora_entrada !== undefined) datos.hora_entrada = normalizarHora(dto.hora_entrada)!;
    if (dto.hora_salida !== undefined) datos.hora_salida = normalizarHora(dto.hora_salida)!;
    if (dto.hora_inicio_comida !== undefined) datos.hora_inicio_comida = normalizarHora(dto.hora_inicio_comida);
    if (dto.hora_fin_comida !== undefined) datos.hora_fin_comida = normalizarHora(dto.hora_fin_comida);
    if (dto.dias_laborales !== undefined) datos.dias_laborales = dto.dias_laborales;
    if (dto.tolerancia_min !== undefined) datos.tolerancia_min = dto.tolerancia_min;
    if (dto.anticipacion_min !== undefined) datos.anticipacion_min = dto.anticipacion_min;
    if (dto.minutos_minimos_extra !== undefined) datos.minutos_minimos_extra = dto.minutos_minimos_extra;
    return datos;
  }

  /** Entrada < inicio comida < fin comida < salida (mismo día). */
  private validarHoras(h: Partial<Horario>) {
    const entrada = horaAMinutos(h.hora_entrada!);
    const salida = horaAMinutos(h.hora_salida!);
    if (salida <= entrada) {
      throw new BadRequestException('La hora de salida debe ser posterior a la de entrada');
    }
    const conInicio = !!h.hora_inicio_comida;
    const conFin = !!h.hora_fin_comida;
    if (conInicio !== conFin) {
      throw new BadRequestException('Indica ambas horas de comida (salida y regreso) o ninguna');
    }
    if (conInicio && conFin) {
      const inicio = horaAMinutos(h.hora_inicio_comida!);
      const fin = horaAMinutos(h.hora_fin_comida!);
      if (!(entrada < inicio && inicio < fin && fin < salida)) {
        throw new BadRequestException(
          'La comida debe quedar dentro de la jornada: entrada < salida a comer < regreso < salida',
        );
      }
    }
  }
}

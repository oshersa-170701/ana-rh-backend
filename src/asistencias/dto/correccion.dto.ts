import { IsEnum, IsString, IsUUID, Matches, MaxLength, MinLength } from 'class-validator';
import { TipoEvento } from '../entities/asistencia.entity';

const HORA = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;

class ConMotivo {
  @IsString()
  @MinLength(10, { message: 'Explica el motivo de la corrección (mínimo 10 caracteres)' })
  @MaxLength(500)
  motivo!: string;
}

/** Agregar una checada que faltó (olvido, falla del kiosco, etc.). */
export class CrearCorreccionDto extends ConMotivo {
  @IsUUID('all', { message: 'empleado_id debe ser un UUID válido' })
  empleado_id!: string;

  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'La fecha debe tener formato YYYY-MM-DD' })
  fecha!: string;

  @IsEnum(TipoEvento, { message: 'Tipo de evento inválido' })
  tipo_evento!: TipoEvento;

  @Matches(HORA, { message: 'La hora debe tener formato HH:MM' })
  hora!: string;
}

/** Cambiar la hora de una checada existente. */
export class EditarCorreccionDto extends ConMotivo {
  @Matches(HORA, { message: 'La hora debe tener formato HH:MM' })
  hora!: string;
}

/** Eliminar una checada (por ejemplo, registrada por error). */
export class EliminarCorreccionDto extends ConMotivo {}

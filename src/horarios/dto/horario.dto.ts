import { PartialType } from '@nestjs/mapped-types';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';

const HORA = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;
const MSG_HORA = 'debe tener formato HH:MM';

export class CreateHorarioDto {
  /** Obligatorio para superadmin; al supervisor se le asigna su sucursal. */
  @IsOptional()
  @IsUUID('all', { message: 'sucursal_id debe ser un UUID válido' })
  sucursal_id?: string;

  @IsString()
  @IsNotEmpty({ message: 'El nombre del horario es obligatorio' })
  @MaxLength(100)
  nombre!: string;

  @Matches(HORA, { message: `hora_entrada ${MSG_HORA}` })
  hora_entrada!: string;

  @Matches(HORA, { message: `hora_salida ${MSG_HORA}` })
  hora_salida!: string;

  @ValidateIf((o) => o.hora_inicio_comida !== null && o.hora_inicio_comida !== undefined && o.hora_inicio_comida !== '')
  @Matches(HORA, { message: `hora_inicio_comida ${MSG_HORA}` })
  hora_inicio_comida?: string | null;

  @ValidateIf((o) => o.hora_fin_comida !== null && o.hora_fin_comida !== undefined && o.hora_fin_comida !== '')
  @Matches(HORA, { message: `hora_fin_comida ${MSG_HORA}` })
  hora_fin_comida?: string | null;

  @IsArray()
  @ArrayMinSize(1, { message: 'Selecciona al menos un día laboral' })
  @ArrayUnique()
  @Type(() => Number)
  @IsInt({ each: true })
  @Min(1, { each: true })
  @Max(7, { each: true })
  dias_laborales!: number[];

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(120)
  tolerancia_min?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(240)
  anticipacion_min?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(240)
  minutos_minimos_extra?: number;
}

export class UpdateHorarioDto extends PartialType(CreateHorarioDto) {}

export class AsignarHorarioDto {
  /** null para quitar el horario. */
  @ValidateIf((o) => o.horario_id !== null)
  @IsUUID('all', { message: 'horario_id debe ser un UUID válido' })
  horario_id!: string | null;

  /** Desde qué fecha aplica (por defecto hoy). Los días anteriores conservan su horario. */
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'desde debe tener formato YYYY-MM-DD' })
  desde?: string;
}

export class FiltroHorariosDto {
  @IsOptional()
  @IsUUID('all')
  tenant_id?: string;

  @IsOptional()
  @IsUUID('all')
  sucursal_id?: string;
}

import { Type } from 'class-transformer';
import { IsBoolean, IsNumber, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min } from 'class-validator';

/** Aprobar o rechazar las horas extra detectadas de un día. */
export class DecisionHorasExtraDto {
  @IsUUID('all', { message: 'empleado_id inválido' })
  empleado_id!: string;

  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'fecha debe ser YYYY-MM-DD' })
  fecha!: string;

  @IsBoolean({ message: 'aprobar debe ser true o false' })
  aprobar!: boolean;

  /** Horas a aprobar (por defecto, todas las detectadas). No puede pasar de lo detectado. */
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  @Max(24)
  horas?: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  motivo?: string;
}

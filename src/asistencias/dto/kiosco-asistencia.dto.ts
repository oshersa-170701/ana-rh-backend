import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsEnum,
  IsNumber,
  IsOptional,
  IsUUID,
  Matches,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { TipoEvento } from '../entities/asistencia.entity';

/** Lo único que el kiosco puede decidir: quién y qué evento. Fecha y hora las pone el servidor. */
export class KioscoAsistenciaDto {
  @IsUUID('all', { message: 'El empleado_id debe ser un UUID válido' })
  empleado_id!: string;

  @IsEnum(TipoEvento, { message: 'Tipo de evento inválido' })
  tipo_evento!: TipoEvento;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(1)
  score_confianza_ia?: number;

  /** Id generado en la tableta: si la respuesta se pierde y se reenvía, no se duplica. */
  @IsOptional()
  @IsUUID('all', { message: 'id_cliente inválido' })
  id_cliente?: string;
}

/** Checada capturada sin internet: aquí sí viaja la fecha y hora de la tableta. */
export class ChecadaSinConexionDto {
  @IsUUID('all', { message: 'id_cliente inválido' })
  id_cliente!: string;

  @IsUUID('all', { message: 'El empleado_id debe ser un UUID válido' })
  empleado_id!: string;

  @IsEnum(TipoEvento, { message: 'Tipo de evento inválido' })
  tipo_evento!: TipoEvento;

  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'fecha debe ser YYYY-MM-DD' })
  fecha!: string;

  @Matches(/^\d{2}:\d{2}(:\d{2})?$/, { message: 'hora debe ser HH:MM[:SS]' })
  hora!: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(1)
  score_confianza_ia?: number;
}

export class SincronizarKioscoDto {
  @IsArray()
  @ArrayMaxSize(500, { message: 'Máximo 500 checadas por envío' })
  @ValidateNested({ each: true })
  @Type(() => ChecadaSinConexionDto)
  registros!: ChecadaSinConexionDto[];
}

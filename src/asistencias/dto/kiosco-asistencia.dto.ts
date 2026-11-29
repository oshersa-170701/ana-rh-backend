import { IsEnum, IsNumber, IsOptional, IsUUID, Max, Min } from 'class-validator';
import { TipoEvento } from '../entities/asistencia.entity';

/** Lo único que el kiosco puede decidir: quién y qué evento. Fecha y hora las pone el servidor. */
export class KioscoAsistenciaDto {
  @IsUUID('4', { message: 'El empleado_id debe ser un UUID válido' })
  empleado_id!: string;

  @IsEnum(TipoEvento, { message: 'Tipo de evento inválido' })
  tipo_evento!: TipoEvento;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(1)
  score_confianza_ia?: number;
}

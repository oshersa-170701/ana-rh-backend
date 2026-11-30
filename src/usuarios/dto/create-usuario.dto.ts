import {
  ArrayUnique,
  IsArray,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateUsuarioDto {
  @IsString()
  @IsNotEmpty({ message: 'El usuario es obligatorio' })
  @MaxLength(100)
  @Matches(/^[a-zA-Z0-9._@-]+$/, { message: 'El usuario solo admite letras, números y . _ @ -' })
  user!: string;

  @IsString()
  @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres' })
  @MaxLength(72)
  password_hash!: string;

  @IsOptional()
  @IsIn(['superadmin', 'admin_empresa'], { message: 'Rol inválido' })
  rol?: 'superadmin' | 'admin_empresa';

  @IsOptional()
  @IsString()
  @MaxLength(150)
  nombre?: string;

  /** Empresas que administra (admin_empresa). */
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsUUID('all', { each: true })
  tenant_ids?: string[];
}

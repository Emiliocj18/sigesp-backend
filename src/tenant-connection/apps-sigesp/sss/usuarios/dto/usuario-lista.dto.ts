import { IsInt, IsOptional, IsString } from 'class-validator';

// DTO de respuesta: usuario de la empresa con su ficha personal aplanada.
// Los campos personales llegan en null cuando el usuario no tiene ficha
// (LEFT JOIN sno_personal); nunca se expone pwdusu.
export class UsuarioListaDto {
  @IsInt()
  idUsuario: number;

  @IsString()
  codusu: string;

  @IsInt()
  usuadm: number;

  @IsInt()
  estusu: number;

  @IsInt()
  idPersonal: number;

  @IsOptional()
  @IsString()
  nombre: string | null;

  @IsOptional()
  @IsString()
  apellido: string | null;

  @IsOptional()
  @IsString()
  cedula: string | null;

  @IsOptional()
  @IsString()
  email: string | null;

  @IsOptional()
  @IsString()
  telefono: string | null;

  @IsOptional()
  @IsString()
  fechaNacimiento: string | null;

  @IsOptional()
  @IsString()
  foto: string | null;

  @IsOptional()
  @IsString()
  ultcon: string | null;
}

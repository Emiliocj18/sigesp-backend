import { IsString, Length } from 'class-validator';

// Query del menú: el sistema es el codsis de 3 caracteres (SSS, BAN, ...).
export class MenuQueryDto {
  @IsString()
  @Length(3, 3)
  sistema: string;
}

// Contrato de salida: el mismo que devolvía menu_dao.php, pero con los
// metadatos del padre ya resueltos cuando get_menu los entrega en null.
export interface MenuChildDto {
  id_component: number;
  codsis?: string;
  url: string;
  icono?: string;
  titulo?: string;
  titulo_modulo?: string;
  id_padre?: number;
  orden?: number;
  visible?: number;
  [key: string]: unknown;
}

export interface MenuItemDto {
  id_component: number;
  titulo_modulo: string;
  icono: string;
  id_padre: number;
  url?: string;
  submenu: MenuChildDto[];
}

// Fila de sss_componentes con los padres del sistema (tipo = 1).
export interface MenuParentRow {
  idComponent: number;
  nomcom: string;
  icono: string;
  idPadre: number;
  orden: number;
  url: string;
}

export interface MenuUserRow {
  idUsuario: number;
  usuadm: number;
}

export interface MenuGroup {
  id_component?: number | null;
  titulo_modulo?: string | null;
  icono?: string | null;
  id_padre?: number | null;
  submenu?: MenuChildDto[];
}

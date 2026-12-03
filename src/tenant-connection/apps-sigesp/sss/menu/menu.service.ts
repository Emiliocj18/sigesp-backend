import {
  BadGatewayException,
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuthenticatedUser } from '../../../../auth/jwt-payload.interface';
import { ITenantQueryRunner } from '../../shared/interfaces/tenant-query-runner.interface';
import {
  MenuChildDto,
  MenuGroup,
  MenuItemDto,
  MenuParentRow,
  MenuUserRow,
} from './dto/menu.dto';

const SQL_USER = `
  SELECT id_usuario AS "idUsuario", usuadm
  FROM sss_usuario
  WHERE codusu = $1 AND id_empresa = $2
`;

// Se evita referenciar s.id_empresa para funcionar también en esquemas donde
// sss_usuario_sistema no tiene esa columna; el alcance de empresa lo da sss_usuario.
const SQL_ASSIGNMENT = `
  SELECT 1
  FROM sss_usuario_sistema s
  WHERE s.id_usuario = $1
    AND s.codsis = $2
    AND EXISTS (
      SELECT 1
      FROM sss_usuario u
      WHERE u.id_usuario = s.id_usuario
        AND u.id_empresa = $3
    )
  LIMIT 1
`;

const SQL_PARENTS = `
  SELECT id_component AS "idComponent",
         nomcom,
         icono,
         id_padre AS "idPadre",
         orden,
         url
  FROM sss_componentes
  WHERE tipo = 1
    AND codsis = $1
    AND visible = 1
  ORDER BY orden, id_component
`;

const SQL_GROUP = 'SELECT get_menu($1, $2, $3) AS menu';

// Menú del sistema autenticado. Reutiliza get_menu (misma permisología del
// legado) y solo arma el sobre; no escribe en la BD.
@Injectable()
export class MenuService {
  constructor(
    @Inject('ITenantQueryRunner')
    private readonly queryRunner: ITenantQueryRunner,
  ) {}

  async getMenu(
    user: AuthenticatedUser,
    sistema: string,
  ): Promise<MenuItemDto[]> {
    const tenantId = this.requireTenant(user);
    const codsis = sistema.trim().toUpperCase();
    const usuario = await this.resolveUser(tenantId, user);

    if (!usuario) {
      throw new NotFoundException('Usuario no encontrado en la empresa');
    }

    if (Number(usuario.usuadm) !== 1) {
      const assigned = await this.isAssigned(
        tenantId,
        usuario.idUsuario,
        codsis,
        user.idEmpresa as number,
      );
      if (!assigned) return [];
    }

    const parentRows = await this.queryRunner.query<MenuParentRow>(
      tenantId,
      SQL_PARENTS,
      [codsis],
    );

    const parents: Array<{ dto: MenuItemDto; prefix: string }> = [];
    let invalidGroups = 0;

    for (const row of parentRows) {
      if (row.idPadre == null) continue;

      const group = await this.loadGroup(
        tenantId,
        usuario.idUsuario,
        codsis,
        row.idPadre,
      );

      if (!group) {
        invalidGroups += 1;
        continue;
      }

      const dto = this.mergeParent(group, row);
      if (dto.submenu.length === 0) continue;

      parents.push({ dto, prefix: firstSegment(row.url) });
    }

    if (parentRows.length > 0 && invalidGroups === parentRows.length) {
      throw new BadGatewayException(
        'No se pudo interpretar el menú del sistema',
      );
    }

    // get_menu(..., 0) agrupa componentes raíz que no cuelgan de un padre
    // tipo 1 (por ejemplo Configuración en SSS). Se reubican por prefijo de URL.
    const orphan = await this.loadGroup(
      tenantId,
      usuario.idUsuario,
      codsis,
      0,
    );
    if (orphan?.submenu?.length) {
      this.mergeOrphans(parents, orphan.submenu);
    }

    return parents.map(({ dto }) => dto);
  }

  private requireTenant(user: AuthenticatedUser): number {
    if (user.tenantId == null) {
      throw new BadRequestException(
        'El token no contiene información de la empresa (tenant)',
      );
    }
    return user.tenantId;
  }

  private async resolveUser(
    tenantId: number,
    user: AuthenticatedUser,
  ): Promise<MenuUserRow | null> {
    if (user.idEmpresa == null) {
      throw new BadRequestException(
        'El token no contiene el id de la empresa del usuario',
      );
    }

    const rows = await this.queryRunner.query<MenuUserRow>(
      tenantId,
      SQL_USER,
      [user.username, user.idEmpresa],
    );
    return rows[0] ?? null;
  }

  private async isAssigned(
    tenantId: number,
    idUsuario: number,
    codsis: string,
    idEmpresa: number,
  ): Promise<boolean> {
    const rows = await this.queryRunner.query<{ assigned: number }>(
      tenantId,
      SQL_ASSIGNMENT,
      [idUsuario, codsis, idEmpresa],
    );
    return rows.length > 0;
  }

  private async loadGroup(
    tenantId: number,
    idUsuario: number,
    codsis: string,
    idPadre: number,
  ): Promise<MenuGroup | null> {
    const rows = await this.queryRunner.query<{ menu: unknown }>(
      tenantId,
      SQL_GROUP,
      [idUsuario, codsis, idPadre],
    );

    const raw = rows[0]?.menu;
    if (raw == null) return null;

    try {
      // get_menu declara RETURNS json: node-postgres lo entrega como objeto.
      // El parseo queda como respaldo por si otra versión lo entrega como texto.
      const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
      if (typeof parsed !== 'object' || parsed === null) return null;
      return parsed as MenuGroup;
    } catch {
      console.warn(
        `[Menu] JSON inválido para el grupo ${idPadre} del sistema ${codsis}`,
      );
      return null;
    }
  }

  // get_menu devuelve los metadatos del padre en null cuando el usuario no
  // tiene fila en sss_usuario_sistema (por ejemplo, un admin de un módulo
  // nuevo). Se completan desde sss_componentes.
  private mergeParent(group: MenuGroup, row: MenuParentRow): MenuItemDto {
    return {
      id_component: group.id_component ?? row.idComponent,
      titulo_modulo: group.titulo_modulo ?? row.nomcom,
      icono: group.icono ?? row.icono,
      id_padre: group.id_padre ?? row.idPadre,
      url: row.url,
      submenu: Array.isArray(group.submenu) ? group.submenu : [],
    };
  }

  private mergeOrphans(
    parents: Array<{ dto: MenuItemDto; prefix: string }>,
    orphans: MenuChildDto[],
  ): void {
    for (const child of orphans) {
      const target = parents.find(
        (parent) => parent.prefix === firstSegment(child.url),
      );
      if (!target) continue;

      const exists = target.dto.submenu.some(
        (item) => item.id_component === child.id_component,
      );
      if (!exists) target.dto.submenu.push(child);
    }

    for (const parent of parents) {
      parent.dto.submenu.sort(
        (a, b) => Number(a.orden ?? 0) - Number(b.orden ?? 0),
      );
    }
  }
}

function firstSegment(url?: string): string {
  return (
    String(url ?? '')
      .trim()
      .toLowerCase()
      .replace(/^\/+/, '')
      .split('/')[0] ?? ''
  );
}

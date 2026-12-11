import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { AuthenticatedUser } from '../../../../auth/jwt-payload.interface';
import { SnoPersonal } from '../../../datasource/entities/sno-personal.entity';
import { PaginacionDto } from '../../shared/dto/paginacion.dto';
import { ITenantRepositoryFactory } from '../../shared/interfaces/tenant-repository-factory.interface';
import { SssUsuario } from '../entities/sss-usuario.entity';
import { UsuarioListaDto } from './dto/usuario-lista.dto';

// Listado de usuarios de la empresa del token. La ficha personal es opcional:
// LEFT JOIN por id_personal + id_empresa para no cruzar empresas (ND-08).
@Injectable()
export class UsuariosService {
  constructor(
    @Inject('ITenantRepositoryFactory')
    private readonly repositoryFactory: ITenantRepositoryFactory,
  ) {}

  async getUsuarios(
    user: AuthenticatedUser,
    query?: PaginacionDto,
  ): Promise<UsuarioListaDto[]> {
    const tenantId = this.requireTenant(user);
    const idEmpresa = this.requireEmpresa(user);

    const rows = await this.repositoryFactory.withRepository(
      tenantId,
      SssUsuario,
      (repo) => {
        const builder = repo
          .createQueryBuilder('u')
          .leftJoin(
            SnoPersonal,
            'p',
            'p.id_personal = u.id_personal AND p.id_empresa = u.id_empresa',
          )
          .select('u.id_usuario', 'idUsuario')
          .addSelect('u.codusu', 'codusu')
          .addSelect('u.usuadm', 'usuadm')
          .addSelect('u.estusu', 'estusu')
          .addSelect('u.id_personal', 'idPersonal')
          .addSelect('p.nomper', 'nombre')
          .addSelect('p.apeper', 'apellido')
          .addSelect('p.cedper', 'cedula')
          .addSelect('p.coreleper', 'email')
          .addSelect('COALESCE(p.telmovper, p.telhabper)', 'telefono')
          .addSelect(`to_char(p.fecnacper, 'YYYY-MM-DD')`, 'fechaNacimiento')
          .addSelect('p.fotper', 'foto')
          // 1900-01-01 es el centinela legado de "nunca ocurrió".
          .addSelect(
            `CASE WHEN u.ultcon = '1900-01-01'::timestamp THEN NULL
                  ELSE to_char(u.ultcon, 'YYYY-MM-DD"T"HH24:MI:SS') END`,
            'ultcon',
          )
          .where('u.id_empresa = :idEmpresa', { idEmpresa })
          .orderBy('u.id_usuario', 'ASC');

        if (query?.limit != null) builder.limit(query.limit);
        if (query?.offset != null) builder.offset(query.offset);

        return builder.getRawMany<UsuarioListaDto>();
      },
    );

    // Las columnas de texto legadas vienen con relleno de espacios.
    return rows.map((row) => ({
      ...row,
      nombre: clean(row.nombre),
      apellido: clean(row.apellido),
      cedula: clean(row.cedula),
      email: clean(row.email),
      telefono: clean(row.telefono),
    }));
  }

  private requireTenant(user: AuthenticatedUser): number {
    if (user.tenantId == null) {
      throw new BadRequestException(
        'El token no contiene información de la empresa (tenant)',
      );
    }
    return user.tenantId;
  }

  private requireEmpresa(user: AuthenticatedUser): number {
    if (user.idEmpresa == null) {
      throw new BadRequestException(
        'El token no contiene el id de la empresa del usuario',
      );
    }
    return user.idEmpresa;
  }
}

function clean(value: string | null | undefined): string | null {
  const text = value?.trim();
  return text ? text : null;
}

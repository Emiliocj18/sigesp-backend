import { BadGatewayException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AuthenticatedUser } from '../../../../auth/jwt-payload.interface';
import { MenuService } from './menu.service';

const admin: AuthenticatedUser = {
  userId: 0,
  username: 'SIGESP',
  tenantId: 1,
  idEmpresa: 1,
};

const limited: AuthenticatedUser = {
  userId: 43,
  username: 'USUARIO',
  tenantId: 1,
  idEmpresa: 1,
};

const parents = [
  {
    idComponent: 11,
    nomcom: 'Definiciones',
    icono: 'table_rows',
    idPadre: 100,
    orden: 10,
    url: '/definiciones',
  },
  {
    idComponent: 19,
    nomcom: 'Procesos',
    icono: 'view_module',
    idPadre: 110,
    orden: 50,
    url: '/procesos',
  },
  {
    idComponent: 20,
    nomcom: 'Reportes',
    icono: 'show_chart',
    idPadre: 120,
    orden: 80,
    url: '/Reportes',
  },
];

const child = (id: number, titulo: string, url: string, orden: number) => ({
  id_component: id,
  codsis: 'SSS',
  url,
  icono: 'settings',
  titulo,
  titulo_modulo: titulo,
  id_padre: 100,
  orden,
  visible: 1,
  administrador: 1,
  insertar: 1,
  actualizar: 1,
  consultar: 1,
  eliminar: 1,
  anular: 1,
  descargar: 1,
  ejecutar: 1,
  enviar: 1,
  imprimir: 1,
  aprobar: 1,
  revaprobar: 1,
  anular_sc: 1,
  revanular_sc: 1,
  contabilizar: 1,
  revcontabilizar: 1,
  anular_c: 1,
  revanular_c: 1,
});

const group = (id: number, titulo: string, submenu: unknown[]) => ({
  id_component: id,
  titulo_modulo: titulo,
  icono: 'settings',
  id_padre: 100,
  submenu,
});

describe('MenuService', () => {
  let service: MenuService;
  const queryRunner = { query: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);

    const moduleRef = await Test.createTestingModule({
      providers: [
        MenuService,
        { provide: 'ITenantQueryRunner', useValue: queryRunner },
      ],
    }).compile();

    service = moduleRef.get(MenuService);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  function mockQueries(options: {
    usuario: { idUsuario: number; usuadm: number };
    assigned?: boolean;
    groups: Record<number, unknown>;
    parentRows?: typeof parents;
  }): void {
    queryRunner.query.mockImplementation(
      (_tenantId: number, sql: string, params: unknown[]) => {
        if (sql.includes('FROM sss_usuario\n')) {
          return Promise.resolve([options.usuario]);
        }
        if (sql.includes('sss_usuario_sistema')) {
          return Promise.resolve(
            options.assigned === false ? [] : [{ assigned: 1 }],
          );
        }
        if (sql.includes('FROM sss_componentes')) {
          return Promise.resolve(options.parentRows ?? parents);
        }
        if (sql.includes('get_menu')) {
          const idPadre = params[2] as number;
          return Promise.resolve([{ menu: options.groups[idPadre] }]);
        }
        return Promise.resolve([]);
      },
    );
  }

  it('devuelve el menú del admin y reubica el grupo raíz por URL', async () => {
    mockQueries({
      usuario: { idUsuario: 0, usuadm: 1 },
      groups: {
        0: group(0, '', [child(12, 'Configuración', '/definiciones/configuracion', 11)]),
        100: group(11, 'Definiciones', [
          child(21, 'Grupo', '/definiciones/grupo', 20),
        ]),
        110: group(19, 'Procesos', [
          child(13, 'Cambiar contraseña', '/procesos/password', 60),
        ]),
        120: group(20, 'Reportes', [
          child(16, 'Permisos', '/reportes/permisos', 90),
        ]),
      },
    });

    const result = await service.getMenu(admin, 'SSS');

    expect(result).toHaveLength(3);
    expect(result[0].titulo_modulo).toBe('Definiciones');
    expect(result[0].submenu.map((item) => item.titulo)).toEqual([
      'Configuración',
      'Grupo',
    ]);
    expect(queryRunner.query).not.toHaveBeenCalledWith(
      1,
      expect.stringContaining('sss_usuario_sistema'),
      expect.anything(),
    );
  });

  it('completa los metadatos del padre cuando get_menu los entrega en null', async () => {
    mockQueries({
      usuario: { idUsuario: 0, usuadm: 1 },
      groups: {
        0: null,
        100: {
          id_component: null,
          titulo_modulo: null,
          icono: null,
          id_padre: null,
          submenu: [child(21, 'Grupo', '/definiciones/grupo', 20)],
        },
        110: null,
        120: null,
      },
      parentRows: [parents[0]],
    });

    const result = await service.getMenu(admin, 'SSS');

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      id_component: 11,
      titulo_modulo: 'Definiciones',
      icono: 'table_rows',
      id_padre: 100,
    });
  });

  it('un no-admin sin asignación recibe un menú vacío', async () => {
    mockQueries({
      usuario: { idUsuario: 43, usuadm: 0 },
      assigned: false,
      groups: {},
    });

    await expect(service.getMenu(limited, 'SSS')).resolves.toEqual([]);
  });

  it('un no-admin solo ve los grupos con submenú permitido', async () => {
    mockQueries({
      usuario: { idUsuario: 43, usuadm: 0 },
      groups: {
        0: group(0, '', []),
        100: group(11, 'Definiciones', []),
        110: group(19, 'Procesos', [
          child(13, 'Cambiar contraseña', '/procesos/password', 60),
        ]),
        120: group(20, 'Reportes', []),
      },
    });

    const result = await service.getMenu(limited, 'SSS');

    expect(result).toHaveLength(1);
    expect(result[0].titulo_modulo).toBe('Procesos');
    expect(result[0].submenu).toHaveLength(1);
  });

  it('omite un padre con JSON inválido y falla si todos son inválidos', async () => {
    mockQueries({
      usuario: { idUsuario: 0, usuadm: 1 },
      groups: {
        0: null,
        100: '{invalid',
        110: group(19, 'Procesos', [
          child(13, 'Cambiar contraseña', '/procesos/password', 60),
        ]),
        120: null,
      },
      parentRows: [parents[0], parents[1]],
    });

    const partial = await service.getMenu(admin, 'SSS');
    expect(partial).toHaveLength(1);

    mockQueries({
      usuario: { idUsuario: 0, usuadm: 1 },
      groups: { 0: null, 100: '{invalid', 110: '{invalid', 120: null },
    });

    await expect(service.getMenu(admin, 'SSS')).rejects.toBeInstanceOf(
      BadGatewayException,
    );
  });

  it('devuelve [] cuando el sistema no tiene padres', async () => {
    mockQueries({
      usuario: { idUsuario: 0, usuadm: 1 },
      groups: { 0: null },
      parentRows: [],
    });

    await expect(service.getMenu(admin, 'BAN')).resolves.toEqual([]);
  });
});

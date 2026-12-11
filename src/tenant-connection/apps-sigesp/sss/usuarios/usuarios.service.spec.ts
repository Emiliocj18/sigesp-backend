import { Test } from '@nestjs/testing';
import { AuthenticatedUser } from '../../../../auth/jwt-payload.interface';
import { UsuariosService } from './usuarios.service';

// Prueba unitaria sin BD real: mockea 'ITenantRepositoryFactory' y el
// QueryBuilder encadenable (patrón de los specs de apps-sigesp).
describe('UsuariosService', () => {
  let service: UsuariosService;
  const repositoryFactory = {
    withRepository: jest.fn(),
    getRepository: jest.fn(),
  };

  const builder: Record<string, jest.Mock> = {
    leftJoin: jest.fn(),
    select: jest.fn(),
    addSelect: jest.fn(),
    where: jest.fn(),
    orderBy: jest.fn(),
    limit: jest.fn(),
    offset: jest.fn(),
    getRawMany: jest.fn(),
  };

  const user: AuthenticatedUser = {
    userId: 3,
    username: 'Jesusc',
    tenantId: 4,
    idEmpresa: 1,
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    for (const method of [
      'leftJoin',
      'select',
      'addSelect',
      'where',
      'orderBy',
      'limit',
      'offset',
    ]) {
      builder[method].mockImplementation(() => builder);
    }

    const moduleRef = await Test.createTestingModule({
      providers: [
        UsuariosService,
        { provide: 'ITenantRepositoryFactory', useValue: repositoryFactory },
      ],
    }).compile();
    service = moduleRef.get(UsuariosService);
    repositoryFactory.withRepository.mockImplementation(
      async (_tenantId, _Entity, fn) =>
        fn({ createQueryBuilder: () => builder }),
    );
  });

  it('devuelve usuarios con y sin ficha personal', async () => {
    builder.getRawMany.mockResolvedValue([
      {
        idUsuario: 3,
        codusu: 'Jesusc',
        usuadm: 1,
        estusu: 1,
        idPersonal: 1,
        nombre: 'Jesus ',
        apellido: ' Cordero ',
        cedula: '26540995',
        email: null,
        telefono: '0424-5564145',
        fechaNacimiento: '1998-12-18',
        foto: null,
        ultcon: null,
      },
      {
        idUsuario: 1,
        codusu: 'ADMINISTRADOR',
        usuadm: 1,
        estusu: 1,
        idPersonal: 0,
        nombre: null,
        apellido: null,
        cedula: null,
        email: null,
        telefono: null,
        fechaNacimiento: null,
        foto: null,
        ultcon: null,
      },
    ]);

    const result = await service.getUsuarios(user);

    expect(result).toHaveLength(2);
    expect(result[0]).toMatchObject({
      idUsuario: 3,
      nombre: 'Jesus',
      apellido: 'Cordero',
      cedula: '26540995',
      telefono: '0424-5564145',
    });
    expect(result[1]).toMatchObject({
      idUsuario: 1,
      idPersonal: 0,
      nombre: null,
      apellido: null,
      cedula: null,
    });
    expect(repositoryFactory.withRepository).toHaveBeenCalledWith(
      4,
      expect.anything(),
      expect.any(Function),
    );
  });

  it('filtra por la empresa del token y ordena por id_usuario', async () => {
    builder.getRawMany.mockResolvedValue([]);

    await service.getUsuarios(user);

    expect(builder.where).toHaveBeenCalledWith('u.id_empresa = :idEmpresa', {
      idEmpresa: 1,
    });
    expect(builder.orderBy).toHaveBeenCalledWith('u.id_usuario', 'ASC');
  });

  it('aplica limit y offset cuando se envían', async () => {
    builder.getRawMany.mockResolvedValue([]);

    await service.getUsuarios(user, { limit: 10, offset: 20 });

    expect(builder.limit).toHaveBeenCalledWith(10);
    expect(builder.offset).toHaveBeenCalledWith(20);
  });

  it('no aplica paginación si no se envía', async () => {
    builder.getRawMany.mockResolvedValue([]);

    await service.getUsuarios(user);

    expect(builder.limit).not.toHaveBeenCalled();
    expect(builder.offset).not.toHaveBeenCalled();
  });

  it('exige idEmpresa en el token', async () => {
    await expect(
      service.getUsuarios({ userId: 1, username: 'u', tenantId: 7 }),
    ).rejects.toThrow('El token no contiene el id de la empresa del usuario');
    expect(repositoryFactory.withRepository).not.toHaveBeenCalled();
  });

  it('exige tenantId en el token', async () => {
    await expect(
      service.getUsuarios({ userId: 1, username: 'u', idEmpresa: 1 }),
    ).rejects.toThrow(
      'El token no contiene información de la empresa (tenant)',
    );
    expect(repositoryFactory.withRepository).not.toHaveBeenCalled();
  });
});

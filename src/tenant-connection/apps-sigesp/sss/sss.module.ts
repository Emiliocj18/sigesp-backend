import { Module } from '@nestjs/common';
import { MenuModule } from './menu/menu.module';
import { PerfilModule } from './perfil/perfil.module';
import { SistemaModule } from './sistema/sistema.module';
import { UsuariosModule } from './usuarios/usuarios.module';

// Agregador del prefijo sss: una subcarpeta por tipo de consulta; añadir un
// recurso = crear su carpeta (module · controller · service · spec · dto/) y
// sumarla aquí. entities/ es común a todos los recursos del prefijo.
@Module({
  imports: [SistemaModule, PerfilModule, MenuModule, UsuariosModule],
})
export class SssModule {}

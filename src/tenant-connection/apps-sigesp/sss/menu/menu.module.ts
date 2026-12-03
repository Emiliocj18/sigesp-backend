import { Module } from '@nestjs/common';
import { AppsSigespSharedModule } from '../../shared/apps-sigesp-shared.module';
import { MenuController } from './menu.controller';
import { MenuService } from './menu.service';

// Menú del sistema autenticado (reemplaza menu_dao.php del backend PHP).
@Module({
  imports: [AppsSigespSharedModule],
  controllers: [MenuController],
  providers: [MenuService],
})
export class MenuModule {}

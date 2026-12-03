import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { JwtAuthGuard } from '../../../../auth/jwt-auth.guard';
import { AuthenticatedUser } from '../../../../auth/jwt-payload.interface';
import { MenuQueryDto } from './dto/menu.dto';
import { MenuService } from './menu.service';

// Menú lateral del módulo. La identidad sale del JWT; el sistema, del query.
@Controller('queries/sss')
@UseGuards(JwtAuthGuard)
export class MenuController {
  constructor(private readonly menuService: MenuService) {}

  @Get('menu')
  getMenu(@Req() req: Request, @Query() query: MenuQueryDto) {
    const user = req.user as AuthenticatedUser;
    return this.menuService.getMenu(user, query.sistema);
  }
}

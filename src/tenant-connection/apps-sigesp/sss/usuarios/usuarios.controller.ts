import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { JwtAuthGuard } from '../../../../auth/jwt-auth.guard';
import { AuthenticatedUser } from '../../../../auth/jwt-payload.interface';
import { PaginacionDto } from '../../shared/dto/paginacion.dto';
import { UsuariosService } from './usuarios.service';

// Listado de usuarios de la empresa autenticada. La identidad (empresa) sale
// del JWT, nunca del cliente.
@Controller('queries/sss')
@UseGuards(JwtAuthGuard)
export class UsuariosController {
  constructor(private readonly usuariosService: UsuariosService) {}

  @Get('usuarios')
  getUsuarios(@Req() req: Request, @Query() query: PaginacionDto) {
    const user = req.user as AuthenticatedUser;
    return this.usuariosService.getUsuarios(user, query);
  }
}

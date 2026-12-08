import { Body, Controller, Delete, Get, Header, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ProfesoresService } from './profesores.service.js';
import { CreateProfesoreDto } from './dto/create-profesores.dto.js';
import { UpdateProfesoreDto } from './dto/update-profesore.dto.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface.js';
import { TipoRol } from '../rol/entities/rol.entity.js';
import { RateLimit } from '../auth/rate-limit/rate-limit.decorator.js';

@ApiTags('Profesores (ADMIN)')
@ApiBearerAuth()
@Roles(TipoRol.ADMIN)
@RateLimit({ cubo: 'admin-profesores', max: 120, ventanaMs: 60_000 })
@Controller('profesores')
export class ProfesoresController {
  constructor(private readonly profesoresService: ProfesoresService) {}

  @Post()
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Crea una cuenta de profesor con usuario y contraseña temporal generada por el servidor' })
  create(@Body() dto: CreateProfesoreDto) {
    return this.profesoresService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Lista las cuentas de profesores' })
  findAll() {
    return this.profesoresService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detalle de una cuenta de profesor' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.profesoresService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Edita el perfil o activa/desactiva la cuenta; el restablecimiento se realiza con contraseña temporal generada' })
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateProfesoreDto) {
    return this.profesoresService.update(id, dto);
  }

  @Patch(':id/desbloquear')
  @ApiOperation({ summary: 'Quita el bloqueo por intentos fallidos' })
  desbloquear(@Param('id', ParseIntPipe) id: number) {
    return this.profesoresService.desbloquear(id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Desactiva la cuenta (baja lógica)' })
  remove(@Param('id', ParseIntPipe) id: number, @CurrentUser() admin: JwtPayload) {
    return this.profesoresService.remove(id, admin);
  }
}

import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { EstudiantesService } from './estudiantes.service.js';
import { CreateEstudianteDto } from './dto/create-estudiante.dto.js';
import { UpdateEstudianteDto } from './dto/update-estudiante.dto.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface.js';
import { TipoRol } from '../rol/entities/rol.entity.js';

@ApiTags('Estudiantes')
@ApiBearerAuth()
@Roles(TipoRol.ADMIN, TipoRol.PROFESOR)
@Controller('estudiantes')
export class EstudiantesController {
  constructor(private readonly estudiantesService: EstudiantesService) {}

  @Post()
  @ApiOperation({ summary: 'Registra un estudiante en uno de tus cursos' })
  create(@Body() dto: CreateEstudianteDto, @CurrentUser() user: JwtPayload) {
    return this.estudiantesService.create(dto, user);
  }

  @Get('curso/:cursoId')
  @ApiOperation({ summary: 'Estudiantes activos de un curso' })
  findAllByCurso(@Param('cursoId', ParseIntPipe) cursoId: number, @CurrentUser() user: JwtPayload) {
    return this.estudiantesService.findAllByCurso(cursoId, user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detalle de un estudiante' })
  findOne(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: JwtPayload) {
    return this.estudiantesService.findOne(id, user);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Edita los datos de un estudiante' })
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateEstudianteDto, @CurrentUser() user: JwtPayload) {
    return this.estudiantesService.update(id, dto, user);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Elimina al estudiante (baja lógica)' })
  remove(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: JwtPayload) {
    return this.estudiantesService.remove(id, user);
  }
}

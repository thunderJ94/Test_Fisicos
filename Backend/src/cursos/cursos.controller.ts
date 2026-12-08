import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { CursosService } from './cursos.service.js';
import { CreateCursoDto } from './dto/create-curso.dto.js';
import { UpdateCursoDto } from './dto/update-curso.dto.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface.js';
import { TipoRol } from '../rol/entities/rol.entity.js';

@ApiTags('Cursos')
@ApiBearerAuth()
@Roles(TipoRol.ADMIN, TipoRol.PROFESOR)
@Controller('cursos')
export class CursosController {
  constructor(private readonly cursosService: CursosService) {}

  @Post()
  @Roles(TipoRol.PROFESOR)
  @ApiOperation({ summary: 'Crea un curso propio (solo PROFESOR · ADMIN recibe 403)' })
  create(@Body() dto: CreateCursoDto, @CurrentUser() user: JwtPayload) {
    return this.cursosService.create(dto, user);
  }

  @Get()
  @ApiOperation({ summary: 'Lista cursos (PROFESOR: los suyos · ADMIN: todos)' })
  @ApiQuery({ name: 'profesorId', required: false, example: 2, description: 'Solo ADMIN: filtra por profesor' })
  findAll(@CurrentUser() user: JwtPayload, @Query('profesorId') profesorId?: string) {
    const id = profesorId !== undefined && profesorId !== '' ? Number(profesorId) : undefined;
    return this.cursosService.findAll(user, Number.isInteger(id) ? id : undefined);
  }

  @Get('profesor/:profesorId')
  @ApiOperation({ summary: 'Cursos de un profesor (un PROFESOR solo puede consultar los suyos)' })
  findAllByProfesor(@Param('profesorId', ParseIntPipe) profesorId: number, @CurrentUser() user: JwtPayload) {
    return this.cursosService.findAllByProfesor(profesorId, user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detalle de un curso con sus estudiantes activos' })
  findOne(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: JwtPayload) {
    return this.cursosService.findOne(id, user);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Edita nombre o gestión del curso' })
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateCursoDto, @CurrentUser() user: JwtPayload) {
    return this.cursosService.update(id, dto, user);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Elimina el curso (baja lógica)' })
  remove(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: JwtPayload) {
    return this.cursosService.remove(id, user);
  }
}

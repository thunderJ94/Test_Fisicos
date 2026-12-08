import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { TipoTestService } from './tipo-test.service.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { TipoRol } from '../rol/entities/rol.entity.js';

@ApiTags('Tipos de test')
@ApiBearerAuth()
@Roles(TipoRol.ADMIN, TipoRol.PROFESOR)
@Controller('tipo-test')
export class TipoTestController {
  constructor(private readonly tipoTestService: TipoTestService) {}

  @Get()
  @ApiOperation({ summary: 'Catálogo de pruebas físicas (Rockport, Cooper)' })
  findAll() {
    return this.tipoTestService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detalle de un tipo de test' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.tipoTestService.findOne(id);
  }
}

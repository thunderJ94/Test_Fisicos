import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RolService } from './rol.service.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { TipoRol } from './entities/rol.entity.js';

@ApiTags('Roles')
@ApiBearerAuth()
@Roles(TipoRol.ADMIN)
@Controller('rol')
export class RolController {
  constructor(private readonly rolService: RolService) {}

  @Get()
  @ApiOperation({ summary: 'Lista los roles del sistema (solo ADMIN)' })
  findAll() {
    return this.rolService.findAll();
  }
}

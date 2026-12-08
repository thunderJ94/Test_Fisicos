import { OmitType, PartialType } from '@nestjs/swagger';
import { CreateCursoDto } from './create-curso.dto.js';

export class UpdateCursoDto extends PartialType(OmitType(CreateCursoDto, ['profesorId'] as const)) {}

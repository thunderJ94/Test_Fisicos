import { OmitType, PartialType } from '@nestjs/swagger';
import { CreateEstudianteDto } from './create-estudiante.dto.js';

/** Todos los campos son opcionales; el curso no se puede cambiar desde aquí. */
export class UpdateEstudianteDto extends PartialType(OmitType(CreateEstudianteDto, ['cursoId'] as const)) {}

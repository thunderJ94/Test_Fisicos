import { PartialType, PickType } from '@nestjs/swagger';
import { CreateSalaTestDto } from './create-sala-test.dto.js';

/** Solo se puede renombrar la sala; curso y tipo de test no cambian una vez creada. */
export class UpdateSalaTestDto extends PartialType(PickType(CreateSalaTestDto, ['titulo'] as const)) {}

import { PartialType, PickType } from '@nestjs/swagger';
import { CreateParticipacionesTestDto } from './create-participaciones-test.dto.js';

/** Corrige las mediciones; el tipo de prueba se deduce de la sala y VO2/valoración se recalculan. */
export class UpdateParticipacionesTestDto extends PartialType(
  PickType(CreateParticipacionesTestDto, ['tiempoSegundos', 'distanciaMetros', 'frecuenciaCardiacaFinal'] as const),
) {}

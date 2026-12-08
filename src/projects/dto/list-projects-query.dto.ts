import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString } from 'class-validator';

export const QUALITY_GATES = ['PASSED', 'FAILED', 'NOT_COMPUTED'] as const;
export type QualityGateStatus = (typeof QUALITY_GATES)[number];

export class ListProjectsQueryDto {
  @ApiPropertyOptional({ description: 'Buscar proyecto por nombre, key o targetUrl.' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ enum: QUALITY_GATES })
  @IsOptional()
  @IsIn(QUALITY_GATES)
  qualityGate?: QualityGateStatus;
}

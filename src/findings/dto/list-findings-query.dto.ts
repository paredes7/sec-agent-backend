import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, IsUUID, Max, Min } from 'class-validator';

export const FINDING_SEVERITIES = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFO'] as const;
export type FindingSeverity = (typeof FINDING_SEVERITIES)[number];

export class ListFindingsQueryDto {
  @ApiPropertyOptional({
    format: 'uuid',
    description: 'Filtrar hallazgos por proyecto.',
  })
  @IsOptional()
  @IsUUID('4', { message: 'projectId debe ser un UUID v4 válido.' })
  projectId?: string;

  @ApiPropertyOptional({
    format: 'uuid',
    description: 'Filtrar hallazgos pertenecientes a una auditoría específica.',
  })
  @IsOptional()
  @IsUUID('4', { message: 'scanId debe ser un UUID v4 válido.' })
  scanId?: string;

  @ApiPropertyOptional({
    enum: FINDING_SEVERITIES,
    description: 'Filtrar por severidad.',
  })
  @IsOptional()
  @IsIn(FINDING_SEVERITIES)
  severity?: FindingSeverity;

  @ApiPropertyOptional({
    example: 'CWE-79',
    description: 'Filtrar por identificador CWE (ej. CWE-89, CWE-79).',
  })
  @IsOptional()
  @IsString()
  cweId?: string;

  @ApiPropertyOptional({
    default: 50,
    minimum: 1,
    maximum: 100,
    description: 'Cantidad máxima de hallazgos a retornar.',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 50;
}

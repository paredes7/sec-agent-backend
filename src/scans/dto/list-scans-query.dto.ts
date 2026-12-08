import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsUUID, Max, Min } from 'class-validator';

export const SCAN_STATUSES = ['PENDING', 'RUNNING', 'COMPLETED', 'FAILED', 'CANCELLED'] as const;
export type ScanStatusFilter = (typeof SCAN_STATUSES)[number];

export class ListScansQueryDto {
  @ApiPropertyOptional({ format: 'uuid', description: 'Filtrar auditorías por proyecto.' })
  @IsOptional()
  @IsUUID('4', { message: 'projectId debe ser un UUID v4 válido.' })
  projectId?: string;

  @ApiPropertyOptional({
    enum: SCAN_STATUSES,
    description: 'Filtrar historial por estado de auditoría.',
  })
  @IsOptional()
  @IsIn(SCAN_STATUSES)
  status?: ScanStatusFilter;

  @ApiPropertyOptional({
    default: 50,
    minimum: 1,
    maximum: 100,
    description: 'Cantidad máxima de auditorías a retornar.',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 50;
}

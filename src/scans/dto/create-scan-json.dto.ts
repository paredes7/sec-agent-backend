import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsIn, IsNotEmpty, IsOptional, IsString, IsUrl, IsUUID } from 'class-validator';

export function toBoolean({ value }: { value: unknown }): boolean {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') return value.trim().toLowerCase() === 'true';
  return false;
}

export class CreateScanJsonDto {
  @ApiProperty({
    description: 'Contenido textual del contrato OpenAPI (YAML/JSON) o Markdown.',
    example: 'openapi: 3.0.0\ninfo:\n  title: Demo API\n  version: 1.0.0',
  })
  @IsString()
  @IsNotEmpty({ message: 'specContent no puede estar vacío.' })
  specContent!: string;

  @ApiProperty({ enum: ['openapi', 'markdown'], default: 'openapi' })
  @IsIn(['openapi', 'markdown'])
  sourceFormat: 'openapi' | 'markdown' = 'openapi';

  @ApiPropertyOptional({ format: 'uuid', description: 'UUID del proyecto al que pertenece esta auditoría.' })
  @IsOptional()
  @IsUUID('4', { message: 'projectId debe ser un UUID v4 válido.' })
  projectId?: string;

  @ApiPropertyOptional({
    description: 'URL objetivo (opcional si el contrato ya declara servers o Base URL).',
    example: 'https://demo.testfire.net',
  })
  @IsOptional()
  @IsUrl({ require_tld: false }, { message: 'targetUrl debe ser una URL http/https válida.' })
  targetUrl?: string;

  @ApiPropertyOptional({ default: true, description: 'Activa heurísticas rápidas sin cuota LLM.' })
  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  useHeuristic = true;

  @ApiPropertyOptional({ default: false, description: 'Habilita payloads SQLi Time-Based Blind.' })
  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  enableTimeBased = false;

  @ApiPropertyOptional({ default: false, description: 'Habilita verificación XSS DOM con Playwright.' })
  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  usePlaywright = false;
}

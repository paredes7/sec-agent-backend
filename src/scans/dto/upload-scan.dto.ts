import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional, IsUrl, IsUUID } from 'class-validator';
import { toBoolean } from './create-scan-json.dto';

export class UploadScanDto {
  @ApiPropertyOptional({ format: 'uuid', description: 'UUID del proyecto al que pertenece esta auditoría.' })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' && value.trim() === '' ? undefined : value))
  @IsUUID('4', { message: 'projectId debe ser un UUID v4 válido.' })
  projectId?: string;

  @ApiPropertyOptional({
    description: 'URL objetivo opcional (anula Base URL declarada en el archivo).',
    example: 'https://demo.testfire.net',
  })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' && value.trim() === '' ? undefined : value))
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

export class UploadScanMultipartDto extends UploadScanDto {
  @ApiProperty({
    type: 'string',
    format: 'binary',
    description: 'Archivo OpenAPI (.yaml, .yml, .json) o Markdown (.md).',
  })
  file!: unknown;
}

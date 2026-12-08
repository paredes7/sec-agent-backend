import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsOptional, IsString, IsUrl, Matches, MaxLength } from 'class-validator';

export class CreateProjectDto {
  @ApiProperty({ example: 'Altoro Mutual Banking API', description: 'Nombre del proyecto.' })
  @IsString()
  @IsNotEmpty({ message: 'El nombre del proyecto es obligatorio.' })
  @MaxLength(120)
  name!: string;

  @ApiPropertyOptional({
    example: 'altoro-mutual-api',
    description: 'Identificador único del proyecto (se autogenera desde name si se omite).',
  })
  @IsOptional()
  @IsString()
  @Matches(/^[a-z0-9][a-z0-9-_]{1,63}$/, {
    message: 'key solo permite minúsculas, números, guiones y guion bajo.',
  })
  key?: string;

  @ApiPropertyOptional({ example: 'Auditoría DAST de endpoints públicos de banca.' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiPropertyOptional({ example: 'https://demo.testfire.net' })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' && value.trim() === '' ? undefined : value))
  @IsUrl({ require_tld: false }, { message: 'targetUrl debe ser una URL http/https válida.' })
  targetUrl?: string;
}

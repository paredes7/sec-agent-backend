import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class FindingIdParamDto {
  @ApiProperty({
    description: 'Identificador UUID del hallazgo en PostgreSQL (Neon).',
    example: '550e8400-e29b-41d4-a716-446655440000',
    format: 'uuid',
  })
  @IsUUID('4', { message: 'El parámetro id debe ser un UUID v4 válido.' })
  id!: string;
}

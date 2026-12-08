import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class ProjectIdParamDto {
  @ApiProperty({ format: 'uuid', description: 'UUID v4 del proyecto.' })
  @IsUUID('4', { message: 'El parámetro id debe ser un UUID v4 válido.' })
  id!: string;
}

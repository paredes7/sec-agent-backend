import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class EngineHealthDto {
  @ApiProperty({ example: 'ok' })
  status!: string;

  @ApiPropertyOptional({ example: 'sec-agent-engine' })
  service?: string;

  @ApiPropertyOptional()
  error?: string;
}

export class HealthResponseDto {
  @ApiProperty({ enum: ['ok', 'degraded'], example: 'ok' })
  status!: 'ok' | 'degraded';

  @ApiProperty({ example: 'sec-agent-backend' })
  gateway!: string;

  @ApiProperty({ enum: ['up', 'down'], example: 'up' })
  database!: 'up' | 'down';

  @ApiProperty({ type: EngineHealthDto })
  engine!: EngineHealthDto | Record<string, unknown>;
}

import { Injectable } from '@nestjs/common';
import { EngineClientService } from '../engine-client/engine-client.service';
import { PrismaService } from '../prisma/prisma.service';
import { HealthResponseDto } from './dto/health-response.dto';

@Injectable()
export class HealthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly engineClient: EngineClientService,
  ) {}

  async check(): Promise<HealthResponseDto> {
    let databaseStatus: 'up' | 'down' = 'down';
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      databaseStatus = 'up';
    } catch {
      databaseStatus = 'down';
    }

    let engine: HealthResponseDto['engine'] = { status: 'down' };
    try {
      engine = await this.engineClient.getHealth();
    } catch (error) {
      engine = {
        status: 'down',
        error: error instanceof Error ? error.message : 'Unreachable',
      };
    }

    const dto = new HealthResponseDto();
    dto.status = databaseStatus === 'up' ? 'ok' : 'degraded';
    dto.gateway = 'sec-agent-backend';
    dto.database = databaseStatus;
    dto.engine = engine;
    return dto;
  }
}

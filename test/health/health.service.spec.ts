import { HealthService } from '../../src/health/health.service';
import { HealthResponseDto } from '../../src/health/dto/health-response.dto';
import { PrismaService } from '../../src/prisma/prisma.service';
import { EngineClientService } from '../../src/engine-client/engine-client.service';

describe('HealthService', () => {
  it('returns ok HealthResponseDto when database and engine respond', async () => {
    const prismaMock = {
      $queryRaw: jest.fn().mockResolvedValue([{ '?column?': 1 }]),
    };
    const engineMock = {
      getHealth: jest.fn().mockResolvedValue({ status: 'ok', service: 'sec-agent-engine' }),
    };

    const service = new HealthService(
      prismaMock as unknown as PrismaService,
      engineMock as unknown as EngineClientService,
    );

    const result = await service.check();

    expect(result).toBeInstanceOf(HealthResponseDto);
    expect(result).toEqual({
      status: 'ok',
      gateway: 'sec-agent-backend',
      database: 'up',
      engine: { status: 'ok', service: 'sec-agent-engine' },
    });
  });

  it('returns degraded HealthResponseDto when database query fails', async () => {
    const prismaMock = {
      $queryRaw: jest.fn().mockRejectedValue(new Error('Connection refused')),
    };
    const engineMock = {
      getHealth: jest.fn().mockRejectedValue(new Error('Engine offline')),
    };

    const service = new HealthService(
      prismaMock as unknown as PrismaService,
      engineMock as unknown as EngineClientService,
    );

    const result = await service.check();

    expect(result).toBeInstanceOf(HealthResponseDto);
    expect(result).toEqual({
      status: 'degraded',
      gateway: 'sec-agent-backend',
      database: 'down',
      engine: { status: 'down', error: 'Engine offline' },
    });
  });
});

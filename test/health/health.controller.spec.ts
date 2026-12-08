import { HealthController } from '../../src/health/health.controller';
import { HealthService } from '../../src/health/health.service';
import { HealthResponseDto } from '../../src/health/dto/health-response.dto';

describe('HealthController', () => {
  it('delegates health check to HealthService', async () => {
    const expected = new HealthResponseDto();
    expected.status = 'ok';
    expected.gateway = 'sec-agent-backend';
    expected.database = 'up';
    expected.engine = { status: 'ok', service: 'sec-agent-engine' };

    const healthServiceMock = {
      check: jest.fn().mockResolvedValue(expected),
    };

    const controller = new HealthController(
      healthServiceMock as unknown as HealthService,
    );

    const result = await controller.check();

    expect(healthServiceMock.check).toHaveBeenCalledTimes(1);
    expect(result).toBe(expected);
  });
});

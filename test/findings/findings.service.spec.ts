import { NotFoundException } from '@nestjs/common';
import { FindingsService } from '../../src/findings/findings.service';
import { FindingResponseDto } from '../../src/findings/dto';
import { PrismaService } from '../../src/prisma/prisma.service';

describe('FindingsService', () => {
  let service: FindingsService;
  let prismaMock: {
    finding: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
    };
  };

  beforeEach(() => {
    prismaMock = {
      finding: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
      },
    };
    service = new FindingsService(prismaMock as unknown as PrismaService);
  });

  it('filters findings using query DTO and maps them to FindingResponseDto', async () => {
    prismaMock.finding.findMany.mockResolvedValue([
      {
        id: '11111111-1111-4111-8111-111111111111',
        scanId: '22222222-2222-4222-8222-222222222222',
        title: 'Reflected XSS en query',
        vulnerabilityType: 'XSS',
        cweId: 'CWE-79',
        severity: 'HIGH',
        cvssScore: 7.4,
        confidenceLevel: 'CONFIRMED',
        confidenceScore: 95,
        justification: 'Canary reflected unencoded',
        operationKey: 'GET /search.jsp',
        path: '/search.jsp',
        method: 'GET',
        parameterName: 'query',
        location: 'query',
        technique: 'reflected_html_canary',
        payload: '<secagent123>',
        detectedDbms: null,
        statusCode: 200,
        reproductionCurl: "curl -i 'https://demo.testfire.net/search.jsp?query=%3Csecagent123%3E'",
        details: {},
        remediation: 'Aplicar context-aware HTML output encoding.',
        createdAt: new Date('2026-12-08T12:00:00Z'),
      },
    ]);

    const result = await service.findAll({ severity: 'HIGH', cweId: 'CWE-79', limit: 20 });

    expect(prismaMock.finding.findMany).toHaveBeenCalledWith({
      where: { severity: 'HIGH', cweId: 'CWE-79' },
      take: 20,
      orderBy: { createdAt: 'desc' },
    });
    expect(result).toHaveLength(1);
    expect(result[0]).toBeInstanceOf(FindingResponseDto);
    expect(result[0].cweId).toBe('CWE-79');
  });

  it('throws NotFoundException when finding UUID does not exist', async () => {
    prismaMock.finding.findUnique.mockResolvedValue(null);

    await expect(
      service.findOne('11111111-1111-4111-8111-111111111111'),
    ).rejects.toThrow(NotFoundException);
  });
});

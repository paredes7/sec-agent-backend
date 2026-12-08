import { ConflictException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../src/prisma/prisma.service';
import { ProjectDetailDto, ProjectListItemDto } from '../../src/projects/dto';
import { ProjectsService } from '../../src/projects/projects.service';

describe('ProjectsService', () => {
  let service: ProjectsService;
  let prismaMock: {
    project: {
      findUnique: jest.Mock;
      create: jest.Mock;
      findMany: jest.Mock;
      delete: jest.Mock;
    };
  };

  beforeEach(() => {
    prismaMock = {
      project: {
        findUnique: jest.fn(),
        create: jest.fn(),
        findMany: jest.fn(),
        delete: jest.fn(),
      },
    };
    service = new ProjectsService(prismaMock as unknown as PrismaService);
  });

  it('creates a project with auto-generated slug key and returns NOT_COMPUTED quality gate', async () => {
    prismaMock.project.findUnique.mockResolvedValue(null);
    prismaMock.project.create.mockResolvedValue({
      id: '11111111-1111-4111-8111-111111111111',
      name: 'Altoro Mutual API',
      key: 'altoro-mutual-api',
      description: null,
      targetUrl: 'https://demo.testfire.net',
      createdAt: new Date(),
      updatedAt: new Date(),
      _count: { scans: 0 },
      scans: [],
    });

    const created = await service.create({
      name: 'Altoro Mutual API',
      targetUrl: 'https://demo.testfire.net',
    });

    expect(created).toBeInstanceOf(ProjectListItemDto);
    expect(created.key).toBe('altoro-mutual-api');
    expect(created.qualityGate).toBe('NOT_COMPUTED');
    expect(created.securityRating).toBe('-');
  });

  it('throws ConflictException when project key already exists', async () => {
    prismaMock.project.findUnique.mockResolvedValue({ id: 'existing' });

    await expect(
      service.create({ name: 'Demo', key: 'demo' }),
    ).rejects.toThrow(ConflictException);
  });

  it('computes FAILED quality gate and D rating when latest completed scan has HIGH finding', async () => {
    prismaMock.project.findUnique.mockResolvedValue({
      id: '11111111-1111-4111-8111-111111111111',
      name: 'Altoro',
      key: 'altoro',
      description: null,
      targetUrl: 'https://demo.testfire.net',
      createdAt: new Date(),
      updatedAt: new Date(),
      _count: { scans: 1 },
      scans: [
        {
          id: '22222222-2222-4222-8222-222222222222',
          projectId: '11111111-1111-4111-8111-111111111111',
          engineScanId: 'eng-1',
          apiTitle: 'demo_testfire.yaml',
          targetUrl: 'https://demo.testfire.net',
          sourceFormat: 'openapi',
          status: 'COMPLETED',
          progressPercentage: 100,
          currentEndpoint: null,
          endpointsTotal: 3,
          endpointsCompleted: 3,
          totalProbesSent: 18,
          detectedDbms: null,
          wafDetected: false,
          wafVendor: null,
          reasoningTrace: [],
          error: null,
          createdAt: new Date(),
          updatedAt: new Date(),
          _count: { findings: 1 },
          findings: [{ severity: 'HIGH' }],
        },
      ],
    });

    const detail = await service.findOne('11111111-1111-4111-8111-111111111111');

    expect(detail).toBeInstanceOf(ProjectDetailDto);
    expect(detail.qualityGate).toBe('FAILED');
    expect(detail.securityRating).toBe('D');
    expect(detail.openIssuesCount).toBe(1);
    expect(detail.scans).toHaveLength(1);
  });

  it('throws NotFoundException when project id is missing', async () => {
    prismaMock.project.findUnique.mockResolvedValue(null);

    await expect(service.findOne('missing')).rejects.toThrow(NotFoundException);
  });
});

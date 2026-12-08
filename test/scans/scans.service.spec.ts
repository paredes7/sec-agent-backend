import { BadRequestException, NotFoundException } from '@nestjs/common';
import { ScansService } from '../../src/scans/scans.service';
import { PrismaService } from '../../src/prisma/prisma.service';
import { EngineClientService } from '../../src/engine-client/engine-client.service';
import { ScanListItemDto, ScanResponseDto, UploadScanDto } from '../../src/scans/dto';

describe('ScansService', () => {
  let service: ScansService;
  let prismaMock: {
    scan: {
      create: jest.Mock;
      findMany: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
    };
    finding: {
      deleteMany: jest.Mock;
      createMany: jest.Mock;
    };
    $transaction: jest.Mock;
  };
  let engineMock: {
    uploadScan: jest.Mock;
    startJsonScan: jest.Mock;
    getStatus: jest.Mock;
    getReport: jest.Mock;
    cancelScan: jest.Mock;
  };

  beforeEach(() => {
    prismaMock = {
      scan: {
        create: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      finding: {
        deleteMany: jest.fn(),
        createMany: jest.fn(),
      },
      $transaction: jest.fn(),
    };

    engineMock = {
      uploadScan: jest.fn(),
      startJsonScan: jest.fn(),
      getStatus: jest.fn(),
      getReport: jest.fn(),
      cancelScan: jest.fn(),
    };

    service = new ScansService(
      prismaMock as unknown as PrismaService,
      engineMock as unknown as EngineClientService,
    );
  });

  it('rejects upload when no file is provided', async () => {
    await expect(
      service.createFromUpload(undefined as unknown as Express.Multer.File, new UploadScanDto()),
    ).rejects.toThrow(BadRequestException);
  });

  it('forwards uploaded file to FastAPI and persists scan record in Prisma', async () => {
    const file = {
      originalname: 'demo_testfire.yaml',
      buffer: Buffer.from('openapi: 3.0.0'),
    } as Express.Multer.File;

    engineMock.uploadScan.mockResolvedValue({
      scan_id: 'eng-123',
      status: 'PENDING',
    });
    engineMock.getStatus.mockResolvedValue({
      scan_id: 'eng-123',
      status: 'RUNNING',
      progress_percentage: 25,
      current_endpoint: 'GET /search.jsp',
      endpoints_completed: 0,
      endpoints_total: 4,
      findings_count: 0,
      created_at: '2026-12-08T12:00:00Z',
      updated_at: '2026-12-08T12:00:01Z',
      error: null,
    });
    prismaMock.scan.create.mockResolvedValue({
      id: 'scan-db-1',
      engineScanId: 'eng-123',
      apiTitle: 'demo_testfire.yaml',
      sourceFormat: 'openapi',
      status: 'RUNNING',
      findings: [],
    });

    const dto = Object.assign(new UploadScanDto(), {
      targetUrl: 'https://demo.testfire.net',
      useHeuristic: true,
    });
    const result = await service.createFromUpload(file, dto);

    expect(engineMock.uploadScan).toHaveBeenCalledWith(file.buffer, 'demo_testfire.yaml', {
      targetUrl: 'https://demo.testfire.net',
      useHeuristic: true,
      enableTimeBased: false,
      usePlaywright: false,
    });
    expect(prismaMock.scan.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          engineScanId: 'eng-123',
          sourceFormat: 'openapi',
          status: 'RUNNING',
          endpointsTotal: 4,
        }),
      }),
    );
    expect(result).toBeInstanceOf(ScanResponseDto);
    expect(result.id).toBe('scan-db-1');
  });

  it('lists scan history mapped as ScanListItemDto with optional status and limit', async () => {
    prismaMock.scan.findMany.mockResolvedValue([
      {
        id: 'scan-db-1',
        engineScanId: 'eng-123',
        apiTitle: 'demo_testfire.yaml',
        targetUrl: 'https://demo.testfire.net',
        sourceFormat: 'openapi',
        status: 'COMPLETED',
        progressPercentage: 100,
        endpointsTotal: 3,
        endpointsCompleted: 3,
        _count: { findings: 2 },
        createdAt: new Date('2026-12-08T12:00:00Z'),
        updatedAt: new Date('2026-12-08T12:01:00Z'),
      },
    ]);

    const items = await service.findAll({ status: 'COMPLETED', limit: 10 });

    expect(prismaMock.scan.findMany).toHaveBeenCalledWith({
      where: { status: 'COMPLETED' },
      take: 10,
      orderBy: { createdAt: 'desc' },
      include: { _count: { select: { findings: true } } },
    });
    expect(items[0]).toBeInstanceOf(ScanListItemDto);
    expect(items[0].findingsCount).toBe(2);
    expect(items[0]._count.findings).toBe(2);
  });

  it('throws NotFoundException when scan id does not exist', async () => {
    prismaMock.scan.findUnique.mockResolvedValue(null);

    await expect(service.findOneAndSync('missing-id')).rejects.toThrow(NotFoundException);
  });

  it('persists findings and scan summary inside a transaction when engine completes', async () => {
    prismaMock.scan.findUnique.mockResolvedValue({
      id: 'scan-db-2',
      engineScanId: 'eng-456',
      status: 'RUNNING',
      findings: [],
    });

    engineMock.getStatus.mockResolvedValue({
      scan_id: 'eng-456',
      status: 'COMPLETED',
      progress_percentage: 100,
      current_endpoint: null,
      endpoints_completed: 3,
      endpoints_total: 3,
      findings_count: 1,
      created_at: '2026-12-08T12:00:00Z',
      updated_at: '2026-12-08T12:00:10Z',
      error: null,
    });

    engineMock.getReport.mockResolvedValue({
      api_title: 'Altoro Mutual API',
      target_url: 'https://demo.testfire.net',
      endpoints_analyzed: 3,
      total_probes_sent: 18,
      detected_dbms: null,
      waf_detected: false,
      waf_vendor: null,
      reasoning_trace: [{ step: 1, action: 'verify_xss_parameter' }],
      findings: [
        {
          title: 'Reflected XSS en parámetro query',
          vulnerability_type: 'XSS',
          cwe_id: 'CWE-79',
          severity: 'HIGH',
          cvss_score: 7.4,
          confidence: {
            level: 'CONFIRMED',
            score_percentage: 95,
            justification: 'Canary token reflected unencoded inside response body.',
          },
          affected: {
            operation_key: 'GET /search.jsp',
            path: '/search.jsp',
            method: 'GET',
            parameter_name: 'query',
            location: 'query',
          },
          evidence: {
            technique: 'reflected_html_canary',
            payload: '<secagent123>',
            detected_dbms: null,
            status_code: 200,
            reproduction_curl: "curl -i 'https://demo.testfire.net/search.jsp?query=%3Csecagent123%3E'",
            details: { snippet: '<secagent123>' },
          },
          remediation: 'Aplicar context-aware HTML output encoding.',
        },
      ],
    });

    const txMock = {
      finding: {
        deleteMany: jest.fn().mockResolvedValue({ count: 0 }),
        createMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      scan: {
        update: jest.fn().mockResolvedValue({
          id: 'scan-db-2',
          status: 'COMPLETED',
          progressPercentage: 100,
          findings: [
          {
            id: 'f-1',
            scanId: 'scan-db-2',
            title: 'Reflected XSS en parámetro query',
            vulnerabilityType: 'XSS',
            cweId: 'CWE-79',
            severity: 'HIGH',
            cvssScore: 7.4,
            confidenceLevel: 'CONFIRMED',
            confidenceScore: 95,
            justification: 'Canary token reflected unencoded inside response body.',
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
            details: { snippet: '<secagent123>' },
            remediation: 'Aplicar context-aware HTML output encoding.',
            createdAt: new Date('2026-12-08T12:00:10Z'),
          },
        ],
        }),
      },
    };
    prismaMock.$transaction.mockImplementation(async (cb: (tx: typeof txMock) => unknown) =>
      cb(txMock),
    );

    const updated = await service.findOneAndSync('scan-db-2');

    expect(engineMock.getReport).toHaveBeenCalledWith('eng-456');
    expect(txMock.finding.deleteMany).toHaveBeenCalledWith({ where: { scanId: 'scan-db-2' } });
    expect(txMock.finding.createMany).toHaveBeenCalledWith({
      data: [
        expect.objectContaining({
          scanId: 'scan-db-2',
          cweId: 'CWE-79',
          cvssScore: 7.4,
          confidenceLevel: 'CONFIRMED',
          parameterName: 'query',
        }),
      ],
    });
    expect(txMock.scan.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'scan-db-2' },
        data: expect.objectContaining({
          status: 'COMPLETED',
          progressPercentage: 100,
          totalProbesSent: 18,
        }),
      }),
    );
    expect(updated).toBeInstanceOf(ScanResponseDto);
    expect(updated.status).toBe('COMPLETED');
    expect(updated.findings).toHaveLength(1);
    expect(updated.findings[0].cweId).toBe('CWE-79');
  });

  it('cancels scan on engine and updates database status', async () => {
    prismaMock.scan.findUnique.mockResolvedValue({
      id: 'scan-db-3',
      engineScanId: 'eng-789',
      status: 'RUNNING',
    });
    engineMock.cancelScan.mockResolvedValue({
      scan_id: 'eng-789',
      status: 'CANCELLED',
      error: 'Cancelled by user',
    });
    prismaMock.scan.update.mockResolvedValue({
      id: 'scan-db-3',
      status: 'CANCELLED',
      findings: [],
    });

    const cancelled = await service.cancel('scan-db-3');

    expect(engineMock.cancelScan).toHaveBeenCalledWith('eng-789');
    expect(cancelled.status).toBe('CANCELLED');
  });
});

import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { EngineClientService } from '../engine-client/engine-client.service';
import { EngineScanSummary, EngineStatusResponse } from '../engine-client/engine.types';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateScanJsonDto,
  ListScansQueryDto,
  ScanListItemDto,
  ScanResponseDto,
  UploadScanDto,
} from './dto';

@Injectable()
export class ScansService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly engineClient: EngineClientService,
  ) {}

  async createFromUpload(file: Express.Multer.File, dto: UploadScanDto): Promise<ScanResponseDto> {
    if (!file) {
      throw new BadRequestException('Debes adjuntar un archivo OpenAPI (.yaml/.json) o Markdown (.md).');
    }

    const engineRes = await this.engineClient.uploadScan(file.buffer, file.originalname, {
      targetUrl: dto.targetUrl,
      useHeuristic: dto.useHeuristic,
      enableTimeBased: dto.enableTimeBased,
      usePlaywright: dto.usePlaywright,
    });

    const initialStatus = await this.safeGetStatus(engineRes.scan_id);
    const isMd = /\.(md|markdown)$/i.test(file.originalname);

    const created = await this.prisma.scan.create({
      data: {
        engineScanId: engineRes.scan_id,
        apiTitle: file.originalname,
        targetUrl: dto.targetUrl?.trim() || null,
        sourceFormat: isMd ? 'markdown' : 'openapi',
        status: initialStatus?.status ?? engineRes.status,
        progressPercentage: initialStatus?.progress_percentage ?? 0,
        endpointsTotal: initialStatus?.endpoints_total ?? 0,
        endpointsCompleted: initialStatus?.endpoints_completed ?? 0,
        currentEndpoint: initialStatus?.current_endpoint ?? null,
      },
      include: { findings: true },
    });

    return ScanResponseDto.fromEntity(created);
  }

  async createFromJson(dto: CreateScanJsonDto): Promise<ScanResponseDto> {
    const engineRes = await this.engineClient.startJsonScan({
      spec_content: dto.specContent,
      source_format: dto.sourceFormat,
      target_url: dto.targetUrl,
      use_heuristic: dto.useHeuristic,
      enable_time_based: dto.enableTimeBased,
      use_playwright: dto.usePlaywright,
    });

    const initialStatus = await this.safeGetStatus(engineRes.scan_id);

    const created = await this.prisma.scan.create({
      data: {
        engineScanId: engineRes.scan_id,
        apiTitle: `Contrato ${dto.sourceFormat.toUpperCase()}`,
        targetUrl: dto.targetUrl?.trim() || null,
        sourceFormat: dto.sourceFormat,
        status: initialStatus?.status ?? engineRes.status,
        progressPercentage: initialStatus?.progress_percentage ?? 0,
        endpointsTotal: initialStatus?.endpoints_total ?? 0,
        endpointsCompleted: initialStatus?.endpoints_completed ?? 0,
        currentEndpoint: initialStatus?.current_endpoint ?? null,
      },
      include: { findings: true },
    });

    return ScanResponseDto.fromEntity(created);
  }

  async findAll(query: ListScansQueryDto = {}): Promise<ScanListItemDto[]> {
    const scans = await this.prisma.scan.findMany({
      where: query.status ? { status: query.status } : undefined,
      take: query.limit ?? 50,
      orderBy: { createdAt: 'desc' },
      include: {
        _count: { select: { findings: true } },
      },
    });
    return scans.map((scan) => ScanListItemDto.fromEntity(scan));
  }

  async findOneAndSync(id: string): Promise<ScanResponseDto> {
    const scan = await this.prisma.scan.findUnique({
      where: { id },
      include: { findings: true },
    });
    if (!scan) {
      throw new NotFoundException(`No se encontró la auditoría '${id}'.`);
    }

    const terminalStates = new Set(['COMPLETED', 'FAILED', 'CANCELLED']);
    if (terminalStates.has(scan.status)) {
      return ScanResponseDto.fromEntity(scan);
    }

    const liveStatus = await this.safeGetStatus(scan.engineScanId);
    if (!liveStatus) {
      return ScanResponseDto.fromEntity(scan);
    }

    if (liveStatus.status === 'COMPLETED') {
      const report = await this.engineClient.getReport(scan.engineScanId);
      const persisted = await this.persistCompletedReport(scan.id, liveStatus, report);
      return ScanResponseDto.fromEntity(persisted);
    }

    const updated = await this.prisma.scan.update({
      where: { id: scan.id },
      data: {
        status: liveStatus.status,
        progressPercentage: liveStatus.progress_percentage,
        currentEndpoint: liveStatus.current_endpoint,
        endpointsTotal: liveStatus.endpoints_total,
        endpointsCompleted: liveStatus.endpoints_completed,
        error: liveStatus.error,
      },
      include: { findings: true },
    });
    return ScanResponseDto.fromEntity(updated);
  }

  async cancel(id: string): Promise<ScanResponseDto> {
    const scan = await this.prisma.scan.findUnique({ where: { id } });
    if (!scan) {
      throw new NotFoundException(`No se encontró la auditoría '${id}'.`);
    }

    const engineStatus = await this.engineClient.cancelScan(scan.engineScanId);
    const cancelled = await this.prisma.scan.update({
      where: { id: scan.id },
      data: {
        status: engineStatus.status,
        error: engineStatus.error,
      },
      include: { findings: true },
    });
    return ScanResponseDto.fromEntity(cancelled);
  }

  private async persistCompletedReport(
    scanId: string,
    liveStatus: EngineStatusResponse,
    report: EngineScanSummary,
  ) {
    return this.prisma.$transaction(async (tx) => {
      await tx.finding.deleteMany({ where: { scanId } });

      if (report.findings.length > 0) {
        await tx.finding.createMany({
          data: report.findings.map((f) => ({
            scanId,
            title: f.title,
            vulnerabilityType: f.vulnerability_type,
            cweId: f.cwe_id,
            severity: f.severity,
            cvssScore: f.cvss_score,
            confidenceLevel: f.confidence.level,
            confidenceScore: f.confidence.score_percentage,
            justification: f.confidence.justification,
            operationKey: f.affected.operation_key,
            path: f.affected.path,
            method: f.affected.method,
            parameterName: f.affected.parameter_name,
            location: f.affected.location,
            technique: f.evidence.technique,
            payload: f.evidence.payload,
            detectedDbms: f.evidence.detected_dbms,
            statusCode: f.evidence.status_code,
            reproductionCurl: f.evidence.reproduction_curl,
            details: f.evidence.details as Prisma.InputJsonValue,
            remediation: f.remediation,
          })),
        });
      }

      return tx.scan.update({
        where: { id: scanId },
        data: {
          apiTitle: report.api_title,
          targetUrl: report.target_url,
          status: 'COMPLETED',
          progressPercentage: 100,
          currentEndpoint: null,
          endpointsTotal: report.endpoints_analyzed,
          endpointsCompleted: liveStatus.endpoints_completed,
          totalProbesSent: report.total_probes_sent,
          detectedDbms: report.detected_dbms,
          wafDetected: report.waf_detected,
          wafVendor: report.waf_vendor,
          reasoningTrace: report.reasoning_trace as unknown as Prisma.InputJsonValue,
        },
        include: { findings: true },
      });
    });
  }

  private async safeGetStatus(engineScanId: string): Promise<EngineStatusResponse | null> {
    try {
      return await this.engineClient.getStatus(engineScanId);
    } catch {
      return null;
    }
  }
}

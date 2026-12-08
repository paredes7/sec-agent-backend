import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Finding, Scan } from '@prisma/client';

export class FindingResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  scanId!: string;

  @ApiProperty({ example: 'Reflected XSS en parámetro query' })
  title!: string;

  @ApiProperty({ example: 'XSS' })
  vulnerabilityType!: string;

  @ApiProperty({ example: 'CWE-79' })
  cweId!: string;

  @ApiProperty({ example: 'HIGH' })
  severity!: string;

  @ApiProperty({ example: 7.4 })
  cvssScore!: number;

  @ApiProperty({ example: 'CONFIRMED' })
  confidenceLevel!: string;

  @ApiProperty({ example: 95 })
  confidenceScore!: number;

  @ApiProperty()
  justification!: string;

  @ApiProperty({ example: 'GET /search.jsp' })
  operationKey!: string;

  @ApiProperty({ example: '/search.jsp' })
  path!: string;

  @ApiProperty({ example: 'GET' })
  method!: string;

  @ApiProperty({ example: 'query' })
  parameterName!: string;

  @ApiProperty({ example: 'query' })
  location!: string;

  @ApiProperty({ example: 'reflected_html_canary' })
  technique!: string;

  @ApiProperty({ example: '<secagent123>' })
  payload!: string;

  @ApiPropertyOptional({ nullable: true })
  detectedDbms!: string | null;

  @ApiPropertyOptional({ nullable: true, example: 200 })
  statusCode!: number | null;

  @ApiProperty()
  reproductionCurl!: string;

  @ApiPropertyOptional({ type: Object, nullable: true })
  details!: unknown;

  @ApiProperty()
  remediation!: string;

  @ApiProperty()
  createdAt!: Date;

  static fromEntity(entity: Finding): FindingResponseDto {
    const dto = new FindingResponseDto();
    dto.id = entity.id;
    dto.scanId = entity.scanId;
    dto.title = entity.title;
    dto.vulnerabilityType = entity.vulnerabilityType;
    dto.cweId = entity.cweId;
    dto.severity = entity.severity;
    dto.cvssScore = entity.cvssScore;
    dto.confidenceLevel = entity.confidenceLevel;
    dto.confidenceScore = entity.confidenceScore;
    dto.justification = entity.justification;
    dto.operationKey = entity.operationKey;
    dto.path = entity.path;
    dto.method = entity.method;
    dto.parameterName = entity.parameterName;
    dto.location = entity.location;
    dto.technique = entity.technique;
    dto.payload = entity.payload;
    dto.detectedDbms = entity.detectedDbms;
    dto.statusCode = entity.statusCode;
    dto.reproductionCurl = entity.reproductionCurl;
    dto.details = entity.details;
    dto.remediation = entity.remediation;
    dto.createdAt = entity.createdAt;
    return dto;
  }
}

export class ScanCountDto {
  @ApiProperty({ example: 1 })
  findings!: number;
}

export class ScanResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  projectId!: string | null;

  @ApiProperty({ example: '09f3c14427c149d4a335d0f3ecec5793' })
  engineScanId!: string;

  @ApiPropertyOptional({ nullable: true, example: 'Altoro Mutual API' })
  apiTitle!: string | null;

  @ApiPropertyOptional({ nullable: true, example: 'https://demo.testfire.net' })
  targetUrl!: string | null;

  @ApiProperty({ example: 'openapi' })
  sourceFormat!: string;

  @ApiProperty({ enum: ['PENDING', 'RUNNING', 'COMPLETED', 'FAILED', 'CANCELLED'] })
  status!: string;

  @ApiProperty({ example: 100 })
  progressPercentage!: number;

  @ApiPropertyOptional({ nullable: true })
  currentEndpoint!: string | null;

  @ApiProperty({ example: 3 })
  endpointsTotal!: number;

  @ApiProperty({ example: 3 })
  endpointsCompleted!: number;

  @ApiProperty({ example: 18 })
  totalProbesSent!: number;

  @ApiPropertyOptional({ nullable: true })
  detectedDbms!: string | null;

  @ApiProperty({ example: false })
  wafDetected!: boolean;

  @ApiPropertyOptional({ nullable: true })
  wafVendor!: string | null;

  @ApiPropertyOptional({ type: [Object], nullable: true })
  reasoningTrace!: unknown;

  @ApiPropertyOptional({ nullable: true })
  error!: string | null;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;

  @ApiProperty({ type: [FindingResponseDto] })
  findings!: FindingResponseDto[];

  static fromEntity(entity: Scan & { findings?: Finding[] }): ScanResponseDto {
    const dto = new ScanResponseDto();
    dto.id = entity.id;
    dto.projectId = entity.projectId ?? null;
    dto.engineScanId = entity.engineScanId;
    dto.apiTitle = entity.apiTitle;
    dto.targetUrl = entity.targetUrl;
    dto.sourceFormat = entity.sourceFormat;
    dto.status = entity.status;
    dto.progressPercentage = entity.progressPercentage;
    dto.currentEndpoint = entity.currentEndpoint;
    dto.endpointsTotal = entity.endpointsTotal;
    dto.endpointsCompleted = entity.endpointsCompleted;
    dto.totalProbesSent = entity.totalProbesSent;
    dto.detectedDbms = entity.detectedDbms;
    dto.wafDetected = entity.wafDetected;
    dto.wafVendor = entity.wafVendor;
    dto.reasoningTrace = entity.reasoningTrace;
    dto.error = entity.error;
    dto.createdAt = entity.createdAt;
    dto.updatedAt = entity.updatedAt;
    dto.findings = (entity.findings ?? []).map((f) => FindingResponseDto.fromEntity(f));
    return dto;
  }
}

export class ScanListItemDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  projectId!: string | null;

  @ApiProperty()
  engineScanId!: string;

  @ApiPropertyOptional({ nullable: true })
  apiTitle!: string | null;

  @ApiPropertyOptional({ nullable: true })
  targetUrl!: string | null;

  @ApiProperty()
  sourceFormat!: string;

  @ApiProperty({ enum: ['PENDING', 'RUNNING', 'COMPLETED', 'FAILED', 'CANCELLED'] })
  status!: string;

  @ApiProperty()
  progressPercentage!: number;

  @ApiProperty()
  endpointsTotal!: number;

  @ApiProperty()
  endpointsCompleted!: number;

  @ApiProperty()
  findingsCount!: number;

  @ApiProperty({ type: ScanCountDto })
  _count!: ScanCountDto;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;

  static fromEntity(entity: Scan & { _count: { findings: number } }): ScanListItemDto {
    const dto = new ScanListItemDto();
    dto.id = entity.id;
    dto.projectId = entity.projectId ?? null;
    dto.engineScanId = entity.engineScanId;
    dto.apiTitle = entity.apiTitle;
    dto.targetUrl = entity.targetUrl;
    dto.sourceFormat = entity.sourceFormat;
    dto.status = entity.status;
    dto.progressPercentage = entity.progressPercentage;
    dto.endpointsTotal = entity.endpointsTotal;
    dto.endpointsCompleted = entity.endpointsCompleted;
    dto.findingsCount = entity._count.findings;
    dto._count = { findings: entity._count.findings };
    dto.createdAt = entity.createdAt;
    dto.updatedAt = entity.updatedAt;
    return dto;
  }
}

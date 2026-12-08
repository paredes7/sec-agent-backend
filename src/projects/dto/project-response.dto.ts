import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Finding, Project, Scan } from '@prisma/client';
import { ScanListItemDto } from '../../scans/dto';
import { QualityGateStatus } from './list-projects-query.dto';

export type SecurityRatingGrade = 'A' | 'B' | 'C' | 'D' | 'E' | '-';

type ScanWithFindings = Scan & {
  findings: Pick<Finding, 'severity'>[];
  _count: { findings: number };
};

function computeMetrics(latestCompleted?: ScanWithFindings): {
  qualityGate: QualityGateStatus;
  securityRating: SecurityRatingGrade;
  openIssuesCount: number;
} {
  if (!latestCompleted) {
    return { qualityGate: 'NOT_COMPUTED', securityRating: '-', openIssuesCount: 0 };
  }

  const count = latestCompleted._count.findings;
  if (count === 0) {
    return { qualityGate: 'PASSED', securityRating: 'A', openIssuesCount: 0 };
  }

  const severities = latestCompleted.findings.map((f) => f.severity.toUpperCase());
  let rating: SecurityRatingGrade = 'B';
  if (severities.includes('CRITICAL')) rating = 'E';
  else if (severities.includes('HIGH')) rating = 'D';
  else if (severities.includes('MEDIUM')) rating = 'C';

  return { qualityGate: 'FAILED', securityRating: rating, openIssuesCount: count };
}

export class ProjectListItemDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  key!: string;

  @ApiPropertyOptional({ nullable: true })
  description!: string | null;

  @ApiPropertyOptional({ nullable: true })
  targetUrl!: string | null;

  @ApiProperty()
  scansCount!: number;

  @ApiProperty({ enum: ['PASSED', 'FAILED', 'NOT_COMPUTED'] })
  qualityGate!: QualityGateStatus;

  @ApiProperty({ enum: ['A', 'B', 'C', 'D', 'E', '-'] })
  securityRating!: SecurityRatingGrade;

  @ApiProperty()
  openIssuesCount!: number;

  @ApiPropertyOptional({ nullable: true })
  lastAnalysisAt!: Date | null;

  @ApiPropertyOptional({ nullable: true })
  latestScanId!: string | null;

  @ApiPropertyOptional({ nullable: true })
  latestScanStatus!: string | null;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;

  static fromEntity(entity: Project & { scans: ScanWithFindings[]; _count: { scans: number } }): ProjectListItemDto {
    const dto = new ProjectListItemDto();
    dto.id = entity.id;
    dto.name = entity.name;
    dto.key = entity.key;
    dto.description = entity.description;
    dto.targetUrl = entity.targetUrl;
    dto.scansCount = entity._count.scans;
    dto.createdAt = entity.createdAt;
    dto.updatedAt = entity.updatedAt;

    const latestAny = entity.scans[0];
    const latestCompleted = entity.scans.find((s) => s.status === 'COMPLETED');
    const metrics = computeMetrics(latestCompleted);

    dto.qualityGate = metrics.qualityGate;
    dto.securityRating = metrics.securityRating;
    dto.openIssuesCount = metrics.openIssuesCount;
    dto.lastAnalysisAt = latestAny ? latestAny.createdAt : null;
    dto.latestScanId = latestAny ? latestAny.id : null;
    dto.latestScanStatus = latestAny ? latestAny.status : null;
    return dto;
  }
}

export class ProjectDetailDto extends ProjectListItemDto {
  @ApiProperty({ type: [ScanListItemDto] })
  scans!: ScanListItemDto[];

  static fromDetailEntity(
    entity: Project & { scans: ScanWithFindings[]; _count: { scans: number } },
  ): ProjectDetailDto {
    const base = ProjectListItemDto.fromEntity(entity);
    const dto = new ProjectDetailDto();
    Object.assign(dto, base);
    dto.scans = entity.scans.map((scan) => ScanListItemDto.fromEntity(scan));
    return dto;
  }
}

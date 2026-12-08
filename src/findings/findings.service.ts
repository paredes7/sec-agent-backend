import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { FindingResponseDto, ListFindingsQueryDto } from './dto';

@Injectable()
export class FindingsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: ListFindingsQueryDto = {}): Promise<FindingResponseDto[]> {
    const findings = await this.prisma.finding.findMany({
      where: {
        ...(query.projectId ? { scan: { projectId: query.projectId } } : {}),
        ...(query.scanId ? { scanId: query.scanId } : {}),
        ...(query.severity ? { severity: query.severity } : {}),
        ...(query.cweId ? { cweId: query.cweId } : {}),
      },
      take: query.limit ?? 50,
      orderBy: { createdAt: 'desc' },
    });

    return findings.map((finding) => FindingResponseDto.fromEntity(finding));
  }

  async findOne(id: string): Promise<FindingResponseDto> {
    const finding = await this.prisma.finding.findUnique({ where: { id } });
    if (!finding) {
      throw new NotFoundException(`No se encontró el hallazgo '${id}'.`);
    }

    return FindingResponseDto.fromEntity(finding);
  }
}

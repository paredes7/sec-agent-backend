import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateProjectDto,
  ListProjectsQueryDto,
  ProjectDetailDto,
  ProjectListItemDto,
} from './dto';

@Injectable()
export class ProjectsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateProjectDto): Promise<ProjectListItemDto> {
    const key = dto.key?.trim() || this.slugifyKey(dto.name);
    const existing = await this.prisma.project.findUnique({ where: { key } });
    if (existing) {
      throw new ConflictException(`Ya existe un proyecto con la clave '${key}'.`);
    }

    const created = await this.prisma.project.create({
      data: {
        name: dto.name.trim(),
        key,
        description: dto.description?.trim() || null,
        targetUrl: dto.targetUrl?.trim() || null,
      },
      include: {
        _count: { select: { scans: true } },
        scans: {
          orderBy: { createdAt: 'desc' },
          include: {
            _count: { select: { findings: true } },
            findings: { select: { severity: true } },
          },
        },
      },
    });

    return ProjectListItemDto.fromEntity(created);
  }

  async findAll(query: ListProjectsQueryDto = {}): Promise<ProjectListItemDto[]> {
    const search = query.search?.trim();
    const projects = await this.prisma.project.findMany({
      where: search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { key: { contains: search, mode: 'insensitive' } },
              { targetUrl: { contains: search, mode: 'insensitive' } },
            ],
          }
        : undefined,
      orderBy: { updatedAt: 'desc' },
      include: {
        _count: { select: { scans: true } },
        scans: {
          orderBy: { createdAt: 'desc' },
          include: {
            _count: { select: { findings: true } },
            findings: { select: { severity: true } },
          },
        },
      },
    });

    const mapped = projects.map((p) => ProjectListItemDto.fromEntity(p));
    if (query.qualityGate) {
      return mapped.filter((item) => item.qualityGate === query.qualityGate);
    }
    return mapped;
  }

  async findOne(id: string): Promise<ProjectDetailDto> {
    const project = await this.prisma.project.findUnique({
      where: { id },
      include: {
        _count: { select: { scans: true } },
        scans: {
          orderBy: { createdAt: 'desc' },
          include: {
            _count: { select: { findings: true } },
            findings: { select: { severity: true } },
          },
        },
      },
    });

    if (!project) {
      throw new NotFoundException(`No se encontró el proyecto '${id}'.`);
    }

    return ProjectDetailDto.fromDetailEntity(project);
  }

  async remove(id: string): Promise<{ deleted: true; id: string }> {
    const existing = await this.prisma.project.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`No se encontró el proyecto '${id}'.`);
    }

    await this.prisma.project.delete({ where: { id } });
    return { deleted: true, id };
  }

  private slugifyKey(name: string): string {
    const base = name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48);
    return base || `project-${Date.now()}`;
  }
}

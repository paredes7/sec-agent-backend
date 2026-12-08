import { Body, Controller, Delete, Get, Param, Post, Query } from '@nestjs/common';
import {
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import {
  CreateProjectDto,
  ListProjectsQueryDto,
  ProjectDetailDto,
  ProjectIdParamDto,
  ProjectListItemDto,
} from './dto';
import { ProjectsService } from './projects.service';

@ApiTags('Projects')
@Controller('api/projects')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Post()
  @ApiOperation({ summary: 'Crear un nuevo proyecto para agrupar análisis DAST' })
  @ApiCreatedResponse({ type: ProjectListItemDto })
  @ApiConflictResponse({ description: 'La clave del proyecto ya existe.' })
  create(@Body() dto: CreateProjectDto): Promise<ProjectListItemDto> {
    return this.projectsService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Listar proyectos con Quality Gate y Security Rating' })
  @ApiOkResponse({ type: [ProjectListItemDto] })
  findAll(@Query() query: ListProjectsQueryDto): Promise<ProjectListItemDto[]> {
    return this.projectsService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener detalle del proyecto y su historial de análisis' })
  @ApiOkResponse({ type: ProjectDetailDto })
  @ApiNotFoundResponse({ description: 'Proyecto no encontrado.' })
  findOne(@Param() params: ProjectIdParamDto): Promise<ProjectDetailDto> {
    return this.projectsService.findOne(params.id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar proyecto y sus auditorías asociadas' })
  @ApiOkResponse({ description: 'Proyecto eliminado.' })
  @ApiNotFoundResponse({ description: 'Proyecto no encontrado.' })
  remove(@Param() params: ProjectIdParamDto): Promise<{ deleted: true; id: string }> {
    return this.projectsService.remove(params.id);
  }
}

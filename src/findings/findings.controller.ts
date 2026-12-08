import { Controller, Get, Param, Query } from '@nestjs/common';
import {
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import {
  FindingIdParamDto,
  FindingResponseDto,
  ListFindingsQueryDto,
} from './dto';
import { FindingsService } from './findings.service';

@ApiTags('Findings')
@Controller('api/findings')
export class FindingsController {
  constructor(private readonly findingsService: FindingsService) {}

  @Get()
  @ApiOperation({ summary: 'Listar y filtrar hallazgos de seguridad persistidos en PostgreSQL' })
  @ApiOkResponse({ type: [FindingResponseDto], description: 'Lista de hallazgos.' })
  findAll(@Query() query: ListFindingsQueryDto): Promise<FindingResponseDto[]> {
    return this.findingsService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Consultar detalle completo de un hallazgo por UUID' })
  @ApiOkResponse({ type: FindingResponseDto, description: 'Detalle del hallazgo.' })
  @ApiNotFoundResponse({ description: 'Hallazgo no encontrado.' })
  findOne(@Param() params: FindingIdParamDto): Promise<FindingResponseDto> {
    return this.findingsService.findOne(params.id);
  }
}

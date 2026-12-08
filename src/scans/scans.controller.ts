import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiAcceptedResponse,
  ApiBadRequestResponse,
  ApiBody,
  ApiConsumes,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import {
  CreateScanJsonDto,
  ListScansQueryDto,
  ScanIdParamDto,
  ScanListItemDto,
  ScanResponseDto,
  UploadScanDto,
  UploadScanMultipartDto,
} from './dto';
import { ScansService } from './scans.service';

@ApiTags('Scans')
@Controller('api/scans')
export class ScansController {
  constructor(private readonly scansService: ScansService) {}

  @Post()
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ summary: 'Iniciar auditoría enviando el contrato en JSON' })
  @ApiAcceptedResponse({ type: ScanResponseDto, description: 'Auditoría creada e iniciada.' })
  @ApiBadRequestResponse({ description: 'Payload inválido.' })
  createFromJson(@Body() dto: CreateScanJsonDto): Promise<ScanResponseDto> {
    return this.scansService.createFromJson(dto);
  }

  @Post('upload')
  @HttpCode(HttpStatus.ACCEPTED)
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Iniciar auditoría subiendo archivo OpenAPI (.yaml/.json) o Markdown (.md)' })
  @ApiBody({ type: UploadScanMultipartDto })
  @ApiAcceptedResponse({ type: ScanResponseDto, description: 'Archivo procesado y auditoría iniciada.' })
  @ApiBadRequestResponse({ description: 'Archivo faltante o parámetros inválidos.' })
  uploadAndCreateScan(
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: UploadScanDto,
  ): Promise<ScanResponseDto> {
    return this.scansService.createFromUpload(file, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Listar historial de auditorías guardadas en PostgreSQL' })
  @ApiOkResponse({ type: [ScanListItemDto], description: 'Historial de auditorías.' })
  findAll(@Query() query: ListScansQueryDto): Promise<ScanListItemDto[]> {
    return this.scansService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Consultar estado en vivo y sincronizar reporte en PostgreSQL' })
  @ApiOkResponse({ type: ScanResponseDto, description: 'Estado o reporte completo de la auditoría.' })
  @ApiNotFoundResponse({ description: 'Auditoría no encontrada.' })
  findOne(@Param() params: ScanIdParamDto): Promise<ScanResponseDto> {
    return this.scansService.findOneAndSync(params.id);
  }

  @Post(':id/cancel')
  @ApiOperation({ summary: 'Cancelar una auditoría en ejecución' })
  @ApiOkResponse({ type: ScanResponseDto, description: 'Auditoría cancelada.' })
  @ApiNotFoundResponse({ description: 'Auditoría no encontrada.' })
  cancel(@Param() params: ScanIdParamDto): Promise<ScanResponseDto> {
    return this.scansService.cancel(params.id);
  }
}

import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  EngineHealthResponse,
  EngineScanCreateResponse,
  EngineScanSummary,
  EngineStatusResponse,
} from './engine.types';

export interface StartJsonScanPayload {
  spec_content: string;
  source_format: 'openapi' | 'markdown';
  target_url?: string;
  use_heuristic: boolean;
  enable_time_based: boolean;
  use_playwright: boolean;
}

export interface UploadScanOptions {
  targetUrl?: string;
  useHeuristic: boolean;
  enableTimeBased: boolean;
  usePlaywright: boolean;
}

@Injectable()
export class EngineClientService {
  private readonly baseUrl: string;

  constructor(private readonly configService: ConfigService) {
    const raw = this.configService.get<string>('ENGINE_BASE_URL') ?? 'http://127.0.0.1:8000';
    this.baseUrl = raw.replace(/\/+$/, '');
  }

  async uploadScan(
    fileBuffer: Buffer,
    filename: string,
    options: UploadScanOptions,
  ): Promise<EngineScanCreateResponse> {
    const form = new FormData();
    const blob = new Blob([new Uint8Array(fileBuffer)], { type: 'application/octet-stream' });
    form.append('file', blob, filename);
    if (options.targetUrl?.trim()) {
      form.append('target_url', options.targetUrl.trim());
    }
    form.append('use_heuristic', String(options.useHeuristic));
    form.append('enable_time_based', String(options.enableTimeBased));
    form.append('use_playwright', String(options.usePlaywright));

    return this.request<EngineScanCreateResponse>('/api/v1/scans/upload', {
      method: 'POST',
      body: form,
    });
  }

  async startJsonScan(payload: StartJsonScanPayload): Promise<EngineScanCreateResponse> {
    return this.request<EngineScanCreateResponse>('/api/v1/scans', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  }

  async getStatus(engineScanId: string): Promise<EngineStatusResponse> {
    return this.request<EngineStatusResponse>(`/api/v1/scans/${engineScanId}/status`);
  }

  async getReport(engineScanId: string): Promise<EngineScanSummary> {
    return this.request<EngineScanSummary>(`/api/v1/scans/${engineScanId}/report`);
  }

  async cancelScan(engineScanId: string): Promise<EngineStatusResponse> {
    return this.request<EngineStatusResponse>(`/api/v1/scans/${engineScanId}/cancel`, {
      method: 'POST',
    });
  }

  async getHealth(): Promise<EngineHealthResponse> {
    return this.request<EngineHealthResponse>('/health');
  }

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}${path}`, init);
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      throw new BadGatewayException(
        `No se pudo conectar con sec-agent-engine (${this.baseUrl}): ${msg}`,
      );
    }

    if (!response.ok) {
      let detail = response.statusText;
      try {
        const body = (await response.json()) as { detail?: string };
        if (body?.detail) {
          detail = typeof body.detail === 'string' ? body.detail : JSON.stringify(body.detail);
        }
      } catch {
        // Mantiene statusText si el cuerpo no es JSON
      }

      if (response.status === 404) {
        throw new NotFoundException(detail);
      }
      if (response.status === 422 || response.status === 400) {
        throw new BadRequestException(detail);
      }
      throw new BadGatewayException(`Error desde sec-agent-engine (${response.status}): ${detail}`);
    }

    return (await response.json()) as T;
  }
}

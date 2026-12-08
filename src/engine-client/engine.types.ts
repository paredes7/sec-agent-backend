export interface EngineScanCreateResponse {
  scan_id: string;
  status: string;
  message: string;
}

export interface EngineStatusResponse {
  scan_id: string;
  status: string;
  progress_percentage: number;
  current_endpoint: string | null;
  endpoints_completed: number;
  endpoints_total: number;
  findings_count: number;
  created_at: string;
  updated_at: string;
  error: string | null;
}

export interface EngineFinding {
  title: string;
  vulnerability_type: string;
  cwe_id: string;
  severity: string;
  cvss_score: number;
  confidence: {
    level: string;
    score_percentage: number;
    justification: string;
  };
  affected: {
    operation_key: string;
    path: string;
    method: string;
    parameter_name: string;
    location: string;
  };
  evidence: {
    technique: string;
    payload: string;
    detected_dbms: string | null;
    status_code: number | null;
    reproduction_curl: string;
    details: Record<string, unknown>;
  };
  remediation: string;
}

export interface EngineReActStep {
  step_number: number;
  operation_key: string;
  parameter_name: string;
  thought: string;
  tool_name: string;
  tool_args: Record<string, unknown>;
  observation: string;
  vulnerable_found: boolean;
}

export interface EngineScanSummary {
  scan_id: string;
  target_url: string;
  api_title: string;
  endpoints_analyzed: number;
  parameters_tested: number;
  total_probes_sent: number;
  detected_dbms: string | null;
  waf_detected: boolean;
  waf_vendor: string | null;
  findings: EngineFinding[];
  reasoning_trace: EngineReActStep[];
}

export interface EngineHealthResponse {
  status: string;
  service: string;
  version: string;
  llm_provider: string;
  llm_model: string;
  active_scans: number;
}

import type { IncidentStatus, RiskLevel, ScanInputType } from '../types/models';

export interface BackendContribution {
  indicator_id: string;
  category: string;
  description: string;
  severity: RiskLevel;
  matched_evidence: string;
  raw_weight: number;
  applied_contribution: number;
  capped: boolean;
  detection_method: string;
  rule_version: string;
}

export interface BackendRiskAssessment {
  risk_score: number;
  risk_level: RiskLevel;
  is_probability: boolean;
  statistical_confidence: number | null;
  scoring_authority: string;
  rule_version: string;
  risk_model_version: string;
  contributions: BackendContribution[];
  recommended_actions: string[];
  cannot_determine: string[];
  summary: string;
}

export interface BackendExplanationContent {
  plain_summary: string;
  why_suspicious: string[];
  supporting_evidence: string[];
  recommended_steps: string[];
  cannot_determine: string[];
}

export interface BackendExplanationResult {
  provider: 'claude' | 'local-fallback';
  ai_status: 'generated' | 'unconfigured' | 'unavailable' | 'timeout' | 'invalid_response';
  model: string | null;
  fallback_reason: string | null;
  content: BackendExplanationContent;
}

export interface BackendScanMetadata {
  char_length: number;
  zero_width_removed: boolean;
  url_count: number;
  payment_id_count: number;
  image_format: string | null;
  image_width: number | null;
  image_height: number | null;
  file_size_bytes: number | null;
  ocr_status: 'not_applicable' | 'available' | 'unavailable' | 'failed';
  ocr_note: string | null;
  qr_payload_count: number;
}

export interface BackendParsedUrl {
  raw_url: string;
  normalized_url: string;
  scheme: string;
  host: string;
  port: number | null;
  path: string;
  flags: string[];
}

export interface BackendScanResponse {
  id?: string | null;
  input_type: ScanInputType;
  normalized_text: string;
  extracted_urls: BackendParsedUrl[];
  payment_identifiers: string[];
  qr_raw_payloads: string[];
  metadata: BackendScanMetadata;
  assessment: BackendRiskAssessment;
  explanation: BackendExplanationResult;
  created_at?: string | null;
}

export interface BackendIncidentEvent {
  id: string;
  event_type: string;
  description: string;
  severity: string;
  created_at: string;
}

export interface BackendEvidenceFile {
  id: string;
  original_filename: string;
  mime_type: string;
  size_bytes: number;
  sha256_hash: string;
  uploaded_at: string;
}

export interface BackendIncident {
  id: string;
  reference: string;
  title: string;
  category: string;
  severity: RiskLevel;
  status: IncidentStatus;
  amount_label: string | null;
  summary: string;
  related_scan_id: string | null;
  created_at: string;
  updated_at: string;
  events: BackendIncidentEvent[];
  evidence_files: BackendEvidenceFile[];
}

export interface BackendDashboardSummary {
  total_scans: number;
  high_risk_findings: number;
  critical_risk_findings: number;
  reported_incidents: number;
  open_incidents: number;
  risk_mix: {
    LOW: number;
    MEDIUM: number;
    HIGH: number;
    CRITICAL: number;
  };
  recent_scans: BackendScanResponse[];
  recent_incidents: BackendIncident[];
}

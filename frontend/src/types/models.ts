export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type ScanInputType = 'text' | 'url' | 'qr' | 'image';

export type IncidentStatus =
  | 'OPEN'
  | 'UNDER_REVIEW'
  | 'ACTION_REQUIRED'
  | 'RESOLVED'
  | 'CLOSED';

export interface IndicatorItem {
  indicator_id: string;
  category: string;
  description: string;
  severity: RiskLevel;
  matched_evidence: string;
  contribution: number;
  detection_method: string;
  rule_version: string;
}

export interface ScanRecordPreview {
  id: string;
  title: string;
  inputType: ScanInputType;
  riskScore: number;
  riskLevel: RiskLevel;
  summary: string;
  createdAt: string;
  indicators: IndicatorItem[];
  recommendedActions: string[];
  explanation: string;
  isDemo: boolean;
}

export interface IncidentTimelineItem {
  id: string;
  label: string;
  timestamp: string;
  severity?: 'normal' | 'warning' | 'critical';
}

export interface EvidenceItemPreview {
  id: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  sha256: string;
  uploadedAt: string;
}

export interface IncidentRecordPreview {
  id: string;
  reference: string;
  title: string;
  category: string;
  severity: RiskLevel;
  status: IncidentStatus;
  amountLabel?: string;
  summary: string;
  createdAt: string;
  updatedAt: string;
  relatedScanId?: string;
  timeline: IncidentTimelineItem[];
  evidence: EvidenceItemPreview[];
  isDemo: boolean;
}

export interface PaymentScenario {
  id: string;
  label: string;
  payee: string;
  amountInr: string;
  contextMessage: string;
  riskScore: number;
  riskLevel: RiskLevel;
  flags: Array<{ title: string; badge: string; tone: 'emerald' | 'amber' | 'danger' | 'neutral' }>;
  guidance: string;
  isDemo: boolean;
}

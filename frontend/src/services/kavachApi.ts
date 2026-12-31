import { getAppEnv } from '../lib/env';
import type {
  BackendDashboardSummary,
  BackendEvidenceFile,
  BackendIncident,
  BackendScanResponse,
} from '../types/api';
import type { IncidentStatus } from '../types/models';
import { apiGet, apiPatchJson, apiPostForm, apiPostJson } from './apiClient';

function isObject(raw: unknown): raw is Record<string, unknown> {
  return typeof raw === 'object' && raw !== null;
}

function isScanResponse(raw: unknown): raw is BackendScanResponse {
  return (
    isObject(raw) &&
    isObject(raw.assessment) &&
    typeof raw.assessment.risk_score === 'number' &&
    isObject(raw.explanation)
  );
}

function isScanList(raw: unknown): raw is BackendScanResponse[] {
  return Array.isArray(raw) && raw.every(isScanResponse);
}

function isIncident(raw: unknown): raw is BackendIncident {
  return (
    isObject(raw) &&
    typeof raw.id === 'string' &&
    typeof raw.reference === 'string' &&
    typeof raw.status === 'string'
  );
}

function isIncidentList(raw: unknown): raw is BackendIncident[] {
  return Array.isArray(raw) && raw.every(isIncident);
}

function isEvidenceFile(raw: unknown): raw is BackendEvidenceFile {
  return isObject(raw) && typeof raw.id === 'string' && typeof raw.sha256_hash === 'string';
}

function isDashboardSummary(raw: unknown): raw is BackendDashboardSummary {
  return (
    isObject(raw) &&
    typeof raw.total_scans === 'number' &&
    typeof raw.reported_incidents === 'number' &&
    isObject(raw.risk_mix)
  );
}

export async function analyzeText(content: string): Promise<BackendScanResponse> {
  const { apiPrefix } = getAppEnv();
  const res = await apiPostJson(`${apiPrefix}/scans/text`, { content }, isScanResponse);
  return res.data;
}

export async function analyzeUrl(url: string): Promise<BackendScanResponse> {
  const { apiPrefix } = getAppEnv();
  const res = await apiPostJson(`${apiPrefix}/scans/url`, { url }, isScanResponse);
  return res.data;
}

export async function analyzeQrImage(file: File): Promise<BackendScanResponse> {
  const { apiPrefix } = getAppEnv();
  const form = new FormData();
  form.append('file', file);
  const res = await apiPostForm(`${apiPrefix}/scans/qr`, form, isScanResponse, { timeoutMs: 15000 });
  return res.data;
}

export async function analyzeScreenshot(file: File): Promise<BackendScanResponse> {
  const { apiPrefix } = getAppEnv();
  const form = new FormData();
  form.append('file', file);
  const res = await apiPostForm(`${apiPrefix}/scans/image`, form, isScanResponse, {
    timeoutMs: 20000,
  });
  return res.data;
}

export async function fetchScans(): Promise<BackendScanResponse[]> {
  const { apiPrefix } = getAppEnv();
  const res = await apiGet(`${apiPrefix}/scans`, isScanList);
  return res.data;
}

export async function fetchScanById(id: string): Promise<BackendScanResponse> {
  const { apiPrefix } = getAppEnv();
  const res = await apiGet(`${apiPrefix}/scans/${encodeURIComponent(id)}`, isScanResponse);
  return res.data;
}

export async function fetchDashboardSummary(): Promise<BackendDashboardSummary> {
  const { apiPrefix } = getAppEnv();
  const res = await apiGet(`${apiPrefix}/dashboard/summary`, isDashboardSummary);
  return res.data;
}

export async function fetchIncidents(params?: {
  status?: string;
  q?: string;
}): Promise<BackendIncident[]> {
  const { apiPrefix } = getAppEnv();
  const qs = new URLSearchParams();
  if (params?.status && params.status !== 'ALL') {
    qs.set('status', params.status);
  }
  if (params?.q?.trim()) {
    qs.set('q', params.q.trim());
  }
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  const res = await apiGet(`${apiPrefix}/incidents${suffix}`, isIncidentList);
  return res.data;
}

export async function fetchIncidentById(id: string): Promise<BackendIncident> {
  const { apiPrefix } = getAppEnv();
  const res = await apiGet(`${apiPrefix}/incidents/${encodeURIComponent(id)}`, isIncident);
  return res.data;
}

export async function createIncident(payload: {
  title: string;
  category: string;
  severity: string;
  summary: string;
  amount_label?: string;
  related_scan_id?: string | null;
}): Promise<BackendIncident> {
  const { apiPrefix } = getAppEnv();
  const res = await apiPostJson(`${apiPrefix}/incidents`, payload, isIncident);
  return res.data;
}

export async function updateIncidentStatus(
  id: string,
  status: IncidentStatus,
  note?: string,
): Promise<BackendIncident> {
  const { apiPrefix } = getAppEnv();
  const res = await apiPatchJson(
    `${apiPrefix}/incidents/${encodeURIComponent(id)}`,
    { status, note },
    isIncident,
  );
  return res.data;
}

export async function uploadIncidentEvidence(
  incidentId: string,
  file: File,
): Promise<BackendEvidenceFile> {
  const { apiPrefix } = getAppEnv();
  const form = new FormData();
  form.append('file', file);
  const res = await apiPostForm(
    `${apiPrefix}/incidents/${encodeURIComponent(incidentId)}/evidence`,
    form,
    isEvidenceFile,
    { timeoutMs: 15000 },
  );
  return res.data;
}

export function getIncidentReportUrl(incidentId: string): string {
  const { apiBaseUrl, apiPrefix } = getAppEnv();
  return `${apiBaseUrl}${apiPrefix}/incidents/${encodeURIComponent(incidentId)}/report`;
}

const DEFAULT_API_BASE_URL = 'http://127.0.0.1:8000';
const DEFAULT_API_PREFIX = '/api/v1';
const DEFAULT_TIMEOUT_MS = 5000;
const MIN_TIMEOUT_MS = 500;
const MAX_TIMEOUT_MS = 30000;

function normalizeBaseUrl(rawValue: string | undefined): string {
  const trimmed = rawValue?.trim();
  if (!trimmed) {
    return DEFAULT_API_BASE_URL;
  }
  return trimmed.replace(/\/+$/, '');
}

function normalizePrefix(rawValue: string | undefined): string {
  const trimmed = rawValue?.trim();
  if (!trimmed) {
    return DEFAULT_API_PREFIX;
  }
  const withLeadingSlash = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return withLeadingSlash.replace(/\/+$/, '') || DEFAULT_API_PREFIX;
}

function normalizeTimeoutMs(rawValue: string | undefined): number {
  const parsed = Number.parseInt(rawValue?.trim() ?? '', 10);
  if (!Number.isFinite(parsed)) {
    return DEFAULT_TIMEOUT_MS;
  }
  return Math.min(MAX_TIMEOUT_MS, Math.max(MIN_TIMEOUT_MS, parsed));
}

export interface AppEnvConfig {
  readonly apiBaseUrl: string;
  readonly apiPrefix: string;
  readonly apiTimeoutMs: number;
  readonly healthEndpointPath: string;
}

export function getAppEnv(): AppEnvConfig {
  const apiBaseUrl = normalizeBaseUrl(import.meta.env.VITE_API_BASE_URL);
  const apiPrefix = normalizePrefix(import.meta.env.VITE_API_PREFIX);
  const apiTimeoutMs = normalizeTimeoutMs(import.meta.env.VITE_API_TIMEOUT_MS);

  return {
    apiBaseUrl,
    apiPrefix,
    apiTimeoutMs,
    healthEndpointPath: `${apiPrefix}/health`,
  };
}

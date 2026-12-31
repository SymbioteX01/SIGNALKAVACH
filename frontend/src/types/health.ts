export interface HealthPayload {
  status: 'healthy';
  service: string;
  version: string;
}

export interface HealthCheckResult {
  payload: HealthPayload;
  httpStatus: number;
  latencyMs: number;
  checkedAt: string;
  endpoint: string;
}

export type ConnectivityState = 'checking' | 'connected' | 'disconnected';

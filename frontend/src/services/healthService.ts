import { useQuery } from '@tanstack/react-query';
import { getAppEnv } from '../lib/env';
import type { ConnectivityState, HealthCheckResult, HealthPayload } from '../types/health';
import { ApiClientError, apiGet } from './apiClient';

export const HEALTH_QUERY_KEY = ['backend', 'health'] as const;

export function isHealthPayload(raw: unknown): raw is HealthPayload {
  if (typeof raw !== 'object' || raw === null) {
    return false;
  }
  const candidate = raw as Record<string, unknown>;
  return (
    candidate.status === 'healthy' &&
    typeof candidate.service === 'string' &&
    candidate.service.length > 0 &&
    typeof candidate.version === 'string' &&
    candidate.version.length > 0
  );
}

export async function fetchBackendHealth(signal?: AbortSignal): Promise<HealthCheckResult> {
  const { healthEndpointPath } = getAppEnv();
  const response = await apiGet(healthEndpointPath, isHealthPayload, { signal });

  return {
    payload: response.data,
    httpStatus: response.status,
    latencyMs: response.latencyMs,
    checkedAt: new Date().toISOString(),
    endpoint: healthEndpointPath,
  };
}

export interface BackendHealthQueryView {
  state: ConnectivityState;
  result: HealthCheckResult | undefined;
  errorMessage: string | null;
  errorKind: ApiClientError['kind'] | null;
  isChecking: boolean;
  recheck: () => void;
}

export function useBackendHealth(): BackendHealthQueryView {
  const query = useQuery<HealthCheckResult, ApiClientError>({
    queryKey: HEALTH_QUERY_KEY,
    queryFn: ({ signal }) => fetchBackendHealth(signal),
    retry: false,
    refetchOnWindowFocus: false,
  });

  const isChecking = query.isPending || query.isFetching;
  let state: ConnectivityState = 'disconnected';
  if (isChecking) {
    state = 'checking';
  } else if (query.isSuccess) {
    state = 'connected';
  }

  return {
    state,
    result: query.data,
    errorMessage: query.error ? query.error.message : null,
    errorKind: query.error ? query.error.kind : null,
    isChecking,
    recheck: () => {
      void query.refetch();
    },
  };
}

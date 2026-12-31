import { getAppEnv } from '../lib/env';

export type ApiErrorKind = 'timeout' | 'network' | 'http' | 'invalid_response';

export class ApiClientError extends Error {
  readonly kind: ApiErrorKind;
  readonly status?: number;

  constructor(kind: ApiErrorKind, message: string, status?: number) {
    super(message);
    this.name = 'ApiClientError';
    this.kind = kind;
    this.status = status;
  }
}

export interface ApiResponse<TData> {
  data: TData;
  status: number;
  latencyMs: number;
  url: string;
}

export interface ApiRequestOptions {
  timeoutMs?: number;
  signal?: AbortSignal;
}

function getNowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : Date.now();
}

function extractErrorMessage(body: unknown, status: number): string {
  if (typeof body === 'object' && body !== null && 'error' in body) {
    const errObj = (body as { error?: { message?: unknown } }).error;
    if (errObj && typeof errObj.message === 'string' && errObj.message.trim()) {
      return errObj.message;
    }
  }
  return `Backend responded with HTTP ${status}.`;
}

async function executeRequest<TData>(
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
  path: string,
  validate: (raw: unknown) => raw is TData,
  init: { body?: BodyInit; headers?: Record<string, string> },
  options: ApiRequestOptions = {},
): Promise<ApiResponse<TData>> {
  const env = getAppEnv();
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${env.apiBaseUrl}${normalizedPath}`;
  const timeoutMs = options.timeoutMs ?? env.apiTimeoutMs;

  const controller = new AbortController();
  let timedOut = false;

  const timeoutId = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const forwardAbort = () => controller.abort();
  if (options.signal) {
    if (options.signal.aborted) {
      window.clearTimeout(timeoutId);
      throw new ApiClientError('network', 'Request was cancelled.');
    }
    options.signal.addEventListener('abort', forwardAbort, { once: true });
  }

  const startedAt = getNowMs();

  try {
    const response = await fetch(url, {
      method,
      headers: {
        Accept: 'application/json',
        ...init.headers,
      },
      body: init.body,
      signal: controller.signal,
    });

    const latencyMs = Math.max(0, Math.round(getNowMs() - startedAt));

    if (!response.ok) {
      let errBody: unknown = null;
      try {
        errBody = await response.json();
      } catch {
        errBody = null;
      }
      throw new ApiClientError('http', extractErrorMessage(errBody, response.status), response.status);
    }

    let rawJson: unknown;
    try {
      rawJson = await response.json();
    } catch {
      throw new ApiClientError(
        'invalid_response',
        'Backend returned an unreadable JSON payload.',
        response.status,
      );
    }

    if (!validate(rawJson)) {
      throw new ApiClientError(
        'invalid_response',
        'Backend response did not match the expected contract.',
        response.status,
      );
    }

    return {
      data: rawJson,
      status: response.status,
      latencyMs,
      url,
    };
  } catch (error) {
    if (error instanceof ApiClientError) {
      throw error;
    }
    if (timedOut) {
      throw new ApiClientError('timeout', `Backend did not respond within ${timeoutMs} ms.`);
    }
    throw new ApiClientError(
      'network',
      'Unable to reach the backend API. Confirm FastAPI is running and CORS allows this origin.',
    );
  } finally {
    window.clearTimeout(timeoutId);
    if (options.signal) {
      options.signal.removeEventListener('abort', forwardAbort);
    }
  }
}

export async function apiGet<TData>(
  path: string,
  validate: (raw: unknown) => raw is TData,
  options: ApiRequestOptions = {},
): Promise<ApiResponse<TData>> {
  return executeRequest('GET', path, validate, {}, options);
}

export async function apiPostJson<TData>(
  path: string,
  payload: unknown,
  validate: (raw: unknown) => raw is TData,
  options: ApiRequestOptions = {},
): Promise<ApiResponse<TData>> {
  return executeRequest(
    'POST',
    path,
    validate,
    {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
    options,
  );
}

export async function apiPatchJson<TData>(
  path: string,
  payload: unknown,
  validate: (raw: unknown) => raw is TData,
  options: ApiRequestOptions = {},
): Promise<ApiResponse<TData>> {
  return executeRequest(
    'PATCH',
    path,
    validate,
    {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
    options,
  );
}

export async function apiPostForm<TData>(
  path: string,
  formData: FormData,
  validate: (raw: unknown) => raw is TData,
  options: ApiRequestOptions = {},
): Promise<ApiResponse<TData>> {
  return executeRequest('POST', path, validate, { body: formData }, options);
}

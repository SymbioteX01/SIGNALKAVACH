import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError, apiGet } from './apiClient';
import { isHealthPayload } from './healthService';

describe('apiClient and healthService', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('validates strict health response contract', () => {
    expect(
      isHealthPayload({ status: 'healthy', service: 'signalkavach-api', version: '0.1.0' }),
    ).toBe(true);
    expect(isHealthPayload({ status: 'unhealthy', service: 'x', version: '0.1.0' })).toBe(false);
    expect(isHealthPayload({ status: 'healthy', service: '', version: '0.1.0' })).toBe(false);
    expect(isHealthPayload(null)).toBe(false);
  });

  it('maps HTTP error status to ApiClientError with kind http', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('Internal Error', { status: 503 }),
    );

    await expect(apiGet('/api/v1/health', isHealthPayload)).rejects.toMatchObject({
      name: 'ApiClientError',
      kind: 'http',
      status: 503,
    });
  });

  it('aborts hung requests after the configured timeout', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(
      (_input, init) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            reject(new DOMException('The operation was aborted.', 'AbortError'));
          });
        }),
    );

    try {
      await apiGet('/api/v1/health', isHealthPayload, { timeoutMs: 30 });
      expect.fail('Expected timeout error');
    } catch (error) {
      expect(error).toBeInstanceOf(ApiClientError);
      expect((error as ApiClientError).kind).toBe('timeout');
    }
  });
});

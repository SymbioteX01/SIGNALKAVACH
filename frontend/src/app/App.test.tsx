import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppProviders } from './providers';
import { AppRoutes } from './router';
import { createQueryClient } from '../lib/queryClient';

function renderAppAt(initialRoute = '/') {
  const client = createQueryClient();
  return render(
    <AppProviders client={client}>
      <MemoryRouter initialEntries={[initialRoute]}>
        <AppRoutes />
      </MemoryRouter>
    </AppProviders>,
  );
}

describe('SIGNALKAVACH frontend shell', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders branding, development notice, and checking state before response resolves', () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(
      () => new Promise<Response>(() => {}),
    );

    renderAppAt('/');

    expect(screen.getByText('SIGNALKAVACH')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /stop the scam before the money moves/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/under active development/i),
    ).toBeInTheDocument();
    expect(screen.getByTestId('health-status-badge')).toHaveTextContent('Checking');
  });

  it('renders Connected state with backend service metadata when health endpoint succeeds', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          status: 'healthy',
          service: 'signalkavach-api',
          version: '0.1.0',
        }),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        },
      ),
    );

    renderAppAt('/');

    await waitFor(() => {
      expect(screen.getByTestId('health-status-badge')).toHaveTextContent('Connected');
    });

    expect(screen.getByText('signalkavach-api')).toBeInTheDocument();
    expect(screen.getByText('v0.1.0')).toBeInTheDocument();
    expect(screen.getByText('API Connected')).toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(fetchSpy).toHaveBeenCalledWith(
      'http://127.0.0.1:8000/api/v1/health',
      expect.objectContaining({ method: 'GET' }),
    );
  });

  it('renders honest Disconnected state on network failure without retrying infinitely', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockRejectedValue(new TypeError('Failed to fetch'));

    renderAppAt('/');

    await waitFor(() => {
      expect(screen.getByTestId('health-status-badge')).toHaveTextContent('Disconnected');
    });

    expect(screen.getByText(/backend api is currently unreachable/i)).toBeInTheDocument();
    expect(screen.getByText('API Disconnected')).toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    const user = userEvent.setup();
    fetchSpy.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          status: 'healthy',
          service: 'signalkavach-api',
          version: '0.1.0',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    await user.click(screen.getByRole('button', { name: /retry connection/i }));

    await waitFor(() => {
      expect(screen.getByTestId('health-status-badge')).toHaveTextContent('Connected');
    });
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it('treats malformed health payloads as Disconnected', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ status: 'ok' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    renderAppAt('/');

    await waitFor(() => {
      expect(screen.getByTestId('health-status-badge')).toHaveTextContent('Disconnected');
    });
    expect(screen.getByText(/did not match the expected contract/i)).toBeInTheDocument();
  });

  it('renders System Status route with verified payload and honest module readiness', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          status: 'healthy',
          service: 'signalkavach-api',
          version: '0.1.0',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    renderAppAt('/status');

    await waitFor(() => {
      expect(screen.getByText(/verified response payload/i)).toBeInTheDocument();
    });

    expect(
      screen.getByRole('heading', { name: /system status & health/i }),
    ).toBeInTheDocument();
    expect(screen.getByText('Safety checks engine')).toBeInTheDocument();
  });

  it('renders Not Found page for unknown routes', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('offline'));
    renderAppAt('/does-not-exist');

    expect(screen.getByRole('heading', { name: /page not found/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /back to overview/i })).toBeInTheDocument();
  });
});

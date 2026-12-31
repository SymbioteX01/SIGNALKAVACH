import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createQueryClient } from '../lib/queryClient';
import { AppProviders } from './providers';
import { AppRoutes } from './router';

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

function mockHealthyBackend() {
  return vi.spyOn(globalThis, 'fetch').mockResolvedValue(
    new Response(
      JSON.stringify({
        status: 'healthy',
        service: 'signalkavach-api',
        version: '0.1.0',
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    ),
  );
}

describe('SIGNALKAVACH Mission 02 — 7-screen SOC frontend', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders dashboard with branding, honest sample-data labels, and checking state', () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(() => new Promise<Response>(() => {}));
    renderAppAt('/');

    expect(screen.getByText('SIGNALKAVACH')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /stop the scam before the money moves/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/sample preview data/i)).toBeInTheDocument();
    expect(screen.getByTestId('health-status-badge')).toHaveTextContent('Checking');
  });

  it('renders Connected state and verified service details when health endpoint succeeds', async () => {
    const fetchSpy = mockHealthyBackend();
    renderAppAt('/');

    await waitFor(() => {
      expect(screen.getByTestId('health-status-badge')).toHaveTextContent('Connected');
    });

    expect(screen.getByText('signalkavach-api')).toBeInTheDocument();
    expect(screen.getByText('v0.1.0')).toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it('renders Disconnected state on network failure and recovers on manual retry', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockRejectedValue(new TypeError('Failed to fetch'));
    renderAppAt('/');

    await waitFor(() => {
      expect(screen.getByTestId('health-status-badge')).toHaveTextContent('Disconnected');
    });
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
  });

  it('renders Threat Scanner and validates empty/short text inputs', async () => {
    mockHealthyBackend();
    const user = userEvent.setup();
    renderAppAt('/check');

    expect(screen.getByRole('heading', { name: /check before you pay/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /preview analysis/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/at least 5 characters/i);

    await user.click(screen.getByRole('tab', { name: /link/i }));
    expect(screen.getByLabelText(/paste the link/i)).toBeInTheDocument();
  });

  it('renders Scan Analysis screen with risk score and evidence disclaimer', () => {
    mockHealthyBackend();
    renderAppAt('/analysis/demo-scan-001');

    expect(screen.getByRole('heading', { name: /electricity bill sms/i })).toBeInTheDocument();
    expect(screen.getByText(/not a probability of fraud/i)).toBeInTheDocument();
    expect(screen.getByText('92')).toBeInTheDocument();
  });

  it('renders Payment Protection simulation and handles user cancellation decision', async () => {
    mockHealthyBackend();
    const user = userEvent.setup();
    renderAppAt('/protection');

    expect(screen.getByRole('heading', { name: /stop and check/i })).toBeInTheDocument();
    expect(screen.getByText(/your money has not moved/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /cancel payment/i }));
    expect(screen.getByText(/simulated payment cancelled safely/i)).toBeInTheDocument();
  });

  it('renders Incidents list, filters records, and opens Incident Details & Evidence', async () => {
    mockHealthyBackend();
    const user = userEvent.setup();
    renderAppAt('/incidents');

    expect(screen.getByRole('heading', { name: /my reports/i })).toBeInTheDocument();
    await user.type(screen.getByLabelText(/search incidents/i), 'INC-002');
    expect(screen.getByText('Electricity bill scam')).toBeInTheDocument();
    expect(screen.queryByText('Fake delivery fee')).not.toBeInTheDocument();

    await user.click(screen.getByText('Electricity bill scam'));
    expect(
      screen.getByRole('heading', { name: /INC-002: Electricity bill scam/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/1930/i)).toBeInTheDocument();
  });

  it('renders Settings and system health screen with verified payload', async () => {
    mockHealthyBackend();
    renderAppAt('/settings');

    await waitFor(() => {
      expect(screen.getByText(/verified response payload/i)).toBeInTheDocument();
    });
    expect(
      screen.getByRole('heading', { name: /settings and system health/i }),
    ).toBeInTheDocument();
    expect(screen.getByText('Detection rule engine')).toBeInTheDocument();
  });

  it('renders Not Found page for unknown routes', () => {
    mockHealthyBackend();
    renderAppAt('/unknown-route');
    expect(screen.getByRole('heading', { name: /page not found/i })).toBeInTheDocument();
  });
});

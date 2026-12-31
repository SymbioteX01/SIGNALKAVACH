import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createQueryClient } from '../lib/queryClient';
import { AppProviders } from './providers';
import { AppRoutes } from './router';

const HEALTH_PAYLOAD = {
  status: 'healthy',
  service: 'signalkavach-api',
  version: '0.1.0',
};

const SAMPLE_SCAN = {
  id: 'scan-123',
  input_type: 'text',
  normalized_text: 'Electricity disconnected tonight. Share the OTP.',
  extracted_urls: [],
  payment_identifiers: [],
  qr_raw_payloads: [],
  metadata: {
    char_length: 48,
    zero_width_removed: false,
    url_count: 0,
    payment_id_count: 0,
    image_format: null,
    image_width: null,
    image_height: null,
    file_size_bytes: null,
    ocr_status: 'not_applicable',
    ocr_note: null,
    qr_payload_count: 0,
  },
  assessment: {
    risk_score: 81,
    risk_level: 'CRITICAL',
    is_probability: false,
    statistical_confidence: null,
    scoring_authority: 'deterministic-rules-v1',
    rule_version: '1.0.0',
    risk_model_version: '1.0.0',
    contributions: [
      {
        indicator_id: 'RULE-OTP-001',
        category: 'otp_request',
        description: 'Requests sharing or entering a one-time password (OTP).',
        severity: 'CRITICAL',
        matched_evidence: 'Share the OTP',
        raw_weight: 35,
        applied_contribution: 35,
        capped: false,
        detection_method: 'deterministic-rule',
        rule_version: '1.0.0',
      },
    ],
    recommended_actions: ['Do not share any OTP.'],
    cannot_determine: ['Sender identity cannot be verified offline.'],
    summary: 'Detected strong warning indicators.',
  },
  explanation: {
    provider: 'local-fallback',
    ai_status: 'unconfigured',
    model: null,
    fallback_reason: 'Claude API key is not configured on the backend.',
    content: {
      plain_summary: 'Classified as CRITICAL (81/100 additive indicator score).',
      why_suspicious: ['Requests an OTP'],
      supporting_evidence: ['RULE-OTP-001: Share the OTP (+35)'],
      recommended_steps: ['Do not share any OTP.'],
      cannot_determine: ['Sender identity cannot be verified offline.'],
    },
  },
  created_at: '2026-12-31T10:00:00Z',
};

const SAMPLE_INCIDENT = {
  id: 'inc-123',
  reference: 'INC-001',
  title: 'Electricity bill scam',
  category: 'Utility Impersonation',
  severity: 'CRITICAL',
  status: 'OPEN',
  amount_label: '₹1,840',
  summary: 'Suspected scam SMS requesting OTP.',
  related_scan_id: 'scan-123',
  created_at: '2026-12-31T10:05:00Z',
  updated_at: '2026-12-31T10:05:00Z',
  events: [
    {
      id: 'evt-1',
      event_type: 'incident_created',
      description: 'Incident INC-001 logged in SIGNALKAVACH (CRITICAL).',
      severity: 'warning',
      created_at: '2026-12-31T10:05:00Z',
    },
  ],
  evidence_files: [],
};

const SAMPLE_SUMMARY = {
  total_scans: 1,
  high_risk_findings: 0,
  critical_risk_findings: 1,
  reported_incidents: 1,
  open_incidents: 1,
  risk_mix: { LOW: 0, MEDIUM: 0, HIGH: 0, CRITICAL: 1 },
  recent_scans: [SAMPLE_SCAN],
  recent_incidents: [SAMPLE_INCIDENT],
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function mockApiRouter() {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const url = String(input);
    if (url.endsWith('/api/v1/health')) return jsonResponse(HEALTH_PAYLOAD);
    if (url.endsWith('/api/v1/dashboard/summary')) return jsonResponse(SAMPLE_SUMMARY);
    if (url.endsWith('/api/v1/scans/text')) return jsonResponse(SAMPLE_SCAN);
    if (url.endsWith('/api/v1/scans/scan-123')) return jsonResponse(SAMPLE_SCAN);
    if (url.endsWith('/api/v1/scans')) return jsonResponse([SAMPLE_SCAN]);
    if (url.includes('/api/v1/incidents/inc-123')) return jsonResponse(SAMPLE_INCIDENT);
    if (url.includes('/api/v1/incidents')) return jsonResponse([SAMPLE_INCIDENT]);
    return jsonResponse({ error: { code: 'not_found', message: 'Not found' } }, 404);
  });
}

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

describe('SIGNALKAVACH integrated 7-screen frontend', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders live dashboard summary and Connected backend status', async () => {
    mockApiRouter();
    renderAppAt('/');

    await waitFor(() => {
      expect(screen.getByTestId('health-status-badge')).toHaveTextContent('Connected');
    });
    expect(screen.getByText('Signal')).toBeInTheDocument();
    expect(screen.getByText('Kavach')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /stop the scam before the money moves/i }),
    ).toBeInTheDocument();
    expect(await screen.findByText(/live summary from your local signalkavach database/i)).toBeInTheDocument();
    expect(screen.getByText(/Report INC-001: Electricity bill scam/i)).toBeInTheDocument();
  });

  it('shows honest Disconnected state when backend is offline', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('offline'));
    renderAppAt('/');

    await waitFor(() => {
      expect(screen.getByTestId('health-status-badge')).toHaveTextContent('Disconnected');
    });
    expect(screen.getByText(/backend api is currently unreachable/i)).toBeInTheDocument();
  });

  it('submits text in Threat Scanner and navigates to live Analysis view', async () => {
    mockApiRouter();
    const user = userEvent.setup();
    renderAppAt('/check');

    await user.type(
      screen.getByLabelText(/paste the message here/i),
      'Electricity disconnected tonight. Share the OTP.',
    );
    await user.click(screen.getByRole('button', { name: /check this message/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /danger: do not pay/i })).toBeInTheDocument();
    });
    expect(screen.getByText(/local-fallback · unconfigured/i)).toBeInTheDocument();
    expect(screen.getByText('81')).toBeInTheDocument();
  });

  it('handles Payment Protection simulation decision safely', async () => {
    mockApiRouter();
    const user = userEvent.setup();
    renderAppAt('/protection');

    expect(screen.getByText(/your money has not moved/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /cancel payment/i }));
    expect(screen.getByText(/simulated payment cancelled safely/i)).toBeInTheDocument();
  });

  it('loads Incidents and opens Incident Details & Evidence with PDF download link', async () => {
    mockApiRouter();
    const user = userEvent.setup();
    renderAppAt('/incidents');

    const incLink = await screen.findByText(/INC-001 · Electricity bill scam/i);
    await user.click(incLink);

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /INC-001: Electricity bill scam/i }),
      ).toBeInTheDocument();
    });
    const pdfLink = screen.getByRole('link', { name: /download report/i });
    expect(pdfLink).toHaveAttribute(
      'href',
      'http://127.0.0.1:8000/api/v1/incidents/inc-123/report',
    );
    expect(screen.getByText(/1930/)).toBeInTheDocument();
  });

  it('renders Settings and verified health payload', async () => {
    mockApiRouter();
    renderAppAt('/settings');

    await waitFor(() => {
      expect(screen.getByText(/verified response payload/i)).toBeInTheDocument();
    });
    expect(screen.getByText('Safety checks')).toBeInTheDocument();
    expect(screen.getByText('Active · v1.0.0')).toBeInTheDocument();
  });

  it('renders 404 page for unknown routes', () => {
    mockApiRouter();
    renderAppAt('/missing-page');
    expect(screen.getByRole('heading', { name: /page not found/i })).toBeInTheDocument();
  });
});

import { HealthStatusCard } from '../../components/HealthStatusCard';
import { getAppEnv } from '../../lib/env';
import type { BackendHealthQueryView } from '../../services/healthService';

interface StatusPageProps {
  health: BackendHealthQueryView;
}

const MODULE_READINESS = [
  { name: 'Safety checks engine', status: 'Not built yet' },
  { name: 'QR & OCR inspection', status: 'Not built yet' },
  { name: 'AI explanation layer', status: 'Optional · Planned' },
  { name: 'Incident case management', status: 'Not built yet' },
  { name: 'User authentication', status: 'Not built yet' },
  { name: 'Database schema', status: 'Deferred (SQLite-ready)' },
] as const;

export function StatusPage({ health }: StatusPageProps) {
  const env = getAppEnv();

  const serverBadge =
    health.state === 'connected'
      ? {
          label: 'Connected',
          cls: 'border-kavach-emerald/30 bg-kavach-emerald/10 text-kavach-emerald',
        }
      : health.state === 'checking'
        ? {
            label: 'Checking',
            cls: 'border-slate-600 bg-slate-800 text-slate-200',
          }
        : {
            label: 'Not connected',
            cls: 'border-kavach-danger/30 bg-kavach-danger/10 text-kavach-danger',
          };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-100">
          System Status &amp; Health
        </h1>
        <p className="mt-1 text-sm text-kavach-muted">
          Honest runtime readiness for the Mission 01 foundation.
        </p>
      </div>

      <HealthStatusCard health={health} endpointPath={env.healthEndpointPath} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-kavach-border bg-kavach-panel p-6">
          <h2 className="text-base font-semibold text-slate-100">Component Readiness</h2>
          <ul className="mt-4 divide-y divide-kavach-border">
            <li className="flex items-center justify-between py-3 text-sm">
              <span className="text-slate-200">API Server</span>
              <span className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${serverBadge.cls}`}>
                {serverBadge.label}
              </span>
            </li>
            {MODULE_READINESS.map((row) => (
              <li
                key={row.name}
                className="flex items-center justify-between gap-4 py-3 text-sm"
              >
                <span className="text-kavach-muted">{row.name}</span>
                <span className="shrink-0 rounded-full border border-slate-700 bg-kavach-bg px-2.5 py-0.5 text-xs font-medium text-slate-400">
                  {row.status}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-xl border border-kavach-border bg-kavach-panel p-6">
          <h2 className="text-base font-semibold text-slate-100">
            Client API Configuration
          </h2>
          <p className="mt-1 text-xs text-kavach-muted">
            Public runtime parameters only. No credentials or secrets are loaded in the browser.
          </p>

          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex flex-col gap-0.5 rounded-lg border border-kavach-border bg-kavach-bg/70 p-3">
              <dt className="text-xs text-kavach-muted">VITE_API_BASE_URL</dt>
              <dd className="font-mono text-xs text-slate-100">{env.apiBaseUrl}</dd>
            </div>
            <div className="flex flex-col gap-0.5 rounded-lg border border-kavach-border bg-kavach-bg/70 p-3">
              <dt className="text-xs text-kavach-muted">Health Endpoint</dt>
              <dd className="font-mono text-xs text-slate-100">
                GET {env.healthEndpointPath}
              </dd>
            </div>
            <div className="flex flex-col gap-0.5 rounded-lg border border-kavach-border bg-kavach-bg/70 p-3">
              <dt className="text-xs text-kavach-muted">Request Timeout</dt>
              <dd className="font-mono text-xs text-slate-100">{env.apiTimeoutMs} ms</dd>
            </div>
          </dl>

          {health.result ? (
            <div className="mt-4">
              <p className="text-xs font-medium text-kavach-muted">
                Verified response payload
              </p>
              <pre className="mt-1.5 overflow-x-auto rounded-lg border border-kavach-border bg-kavach-bg p-3 font-mono text-xs text-kavach-emerald">
                {JSON.stringify(health.result.payload, null, 2)}
              </pre>
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}

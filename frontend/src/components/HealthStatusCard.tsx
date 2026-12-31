import { AlertCircle, CheckCircle2, Loader2, RefreshCw, Terminal } from 'lucide-react';
import type { BackendHealthQueryView } from '../services/healthService';
import { StatusBadge } from './ui/StatusBadge';

interface HealthStatusCardProps {
  health: BackendHealthQueryView;
  endpointPath: string;
}

function formatCheckedTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Unknown';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export function HealthStatusCard({ health, endpointPath }: HealthStatusCardProps) {
  const { state, result, errorMessage, isChecking, recheck } = health;

  const badgeTone =
    state === 'connected' ? 'emerald' : state === 'checking' ? 'amber' : 'danger';
  const statusLabel =
    state === 'connected' ? 'Connected' : state === 'checking' ? 'Checking' : 'Disconnected';

  return (
    <section
      aria-label="Backend connectivity status"
      aria-live="polite"
      className="sk-card p-5 sm:p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-ink-primary">Server connection</h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            Checking <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-ink-body">GET {endpointPath}</code>
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <span
            data-testid="health-status-badge"
            className="inline-flex items-center gap-1.5"
          >
            {state === 'connected' ? (
              <CheckCircle2 className="h-4 w-4 text-tone-safe" aria-hidden="true" />
            ) : state === 'checking' ? (
              <Loader2 className="h-4 w-4 animate-spin text-amber-600" aria-hidden="true" />
            ) : (
              <AlertCircle className="h-4 w-4 text-tone-danger" aria-hidden="true" />
            )}
            <StatusBadge label={statusLabel} tone={badgeTone} />
          </span>

          <button
            type="button"
            onClick={recheck}
            disabled={isChecking}
            className="sk-btn-secondary py-1.5 text-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isChecking ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{state === 'disconnected' ? 'Retry connection' : 'Check again'}</span>
          </button>
        </div>
      </div>

      {state === 'checking' ? (
        <p className="mt-4 text-xs text-ink-muted">
          Checking backend connectivity against the configured FastAPI server...
        </p>
      ) : null}

      {state === 'connected' && result ? (
        <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl bg-surface-canvas p-3">
            <dt className="text-[11px] font-medium text-ink-muted">Service</dt>
            <dd className="mt-0.5 break-all font-mono text-xs font-semibold text-ink-primary">
              {result.payload.service}
            </dd>
          </div>
          <div className="rounded-xl bg-surface-canvas p-3">
            <dt className="text-[11px] font-medium text-ink-muted">Version</dt>
            <dd className="mt-0.5 font-mono text-xs font-semibold text-tone-safe">
              v{result.payload.version}
            </dd>
          </div>
          <div className="rounded-xl bg-surface-canvas p-3">
            <dt className="text-[11px] font-medium text-ink-muted">HTTP / Latency</dt>
            <dd className="mt-0.5 font-mono text-xs font-semibold text-ink-primary">
              {result.httpStatus} · {result.latencyMs} ms
            </dd>
          </div>
          <div className="rounded-xl bg-surface-canvas p-3">
            <dt className="text-[11px] font-medium text-ink-muted">Last checked</dt>
            <dd className="mt-0.5 font-mono text-xs font-semibold text-ink-primary">
              {formatCheckedTime(result.checkedAt)}
            </dd>
          </div>
        </dl>
      ) : null}

      {state === 'disconnected' ? (
        <div className="mt-4 rounded-xl border border-rose-200 bg-tone-danger-bg p-4">
          <p className="text-sm font-semibold text-tone-danger">
            Backend API is currently unreachable.
          </p>
          <p className="mt-1 text-xs leading-relaxed text-ink-body">
            {errorMessage ?? 'No valid response was received.'} No simulated success state is shown.
          </p>
          <div className="mt-3 flex items-start gap-2 rounded-lg bg-white px-3 py-2 font-mono text-[11px] text-ink-body border border-rose-100">
            <Terminal className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
            <span>.\scripts\start-backend.ps1</span>
          </div>
        </div>
      ) : null}
    </section>
  );
}

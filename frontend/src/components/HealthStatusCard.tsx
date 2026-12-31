import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Server,
  Terminal,
} from 'lucide-react';
import type { BackendHealthQueryView } from '../services/healthService';

interface HealthStatusCardProps {
  health: BackendHealthQueryView;
  endpointPath: string;
}

function formatCheckedTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return 'Unknown';
  }
  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function HealthStatusCard({ health, endpointPath }: HealthStatusCardProps) {
  const { state, result, errorMessage, isChecking, recheck } = health;

  const badgeClasses =
    state === 'connected'
      ? 'border-kavach-emerald/30 bg-kavach-emerald/10 text-kavach-emerald'
      : state === 'checking'
        ? 'border-slate-500/30 bg-slate-800/80 text-slate-200'
        : 'border-kavach-danger/30 bg-kavach-danger/10 text-kavach-danger';

  const statusLabel =
    state === 'connected'
      ? 'Connected'
      : state === 'checking'
        ? 'Checking'
        : 'Disconnected';

  return (
    <section
      aria-label="Backend connectivity status"
      aria-live="polite"
      className="rounded-xl border border-kavach-border bg-kavach-panel p-6 shadow-lg shadow-black/20"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-kavach-border bg-kavach-bg">
            <Server className="h-5 w-5 text-kavach-emerald" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-100">
              Backend Connectivity
            </h2>
            <p className="mt-0.5 text-sm text-kavach-muted">
              Live probe to{' '}
              <code className="rounded bg-kavach-bg px-1.5 py-0.5 font-mono text-xs text-slate-200">
                GET {endpointPath}
              </code>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <span
            data-testid="health-status-badge"
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold tracking-wide ${badgeClasses}`}
          >
            {state === 'connected' ? (
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            ) : state === 'checking' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {statusLabel}
          </span>

          <button
            type="button"
            onClick={recheck}
            disabled={isChecking}
            className="inline-flex items-center gap-1.5 rounded-lg border border-kavach-border bg-kavach-bg px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-kavach-emerald/50 hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isChecking ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            {state === 'disconnected' ? 'Retry connection' : 'Check again'}
          </button>
        </div>
      </div>

      {state === 'checking' ? (
        <div className="mt-5 rounded-lg border border-kavach-border bg-kavach-bg/70 p-4 text-sm text-kavach-muted">
          Checking backend connectivity against the configured FastAPI service...
        </div>
      ) : null}

      {state === 'connected' && result ? (
        <dl className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-kavach-border bg-kavach-bg/70 p-3">
            <dt className="text-xs text-kavach-muted">Service</dt>
            <dd className="mt-1 break-all font-mono text-sm font-medium text-slate-100 sm:truncate">
              {result.payload.service}
            </dd>
          </div>
          <div className="rounded-lg border border-kavach-border bg-kavach-bg/70 p-3">
            <dt className="text-xs text-kavach-muted">Version</dt>
            <dd className="mt-1 font-mono text-sm font-medium text-kavach-emerald">
              v{result.payload.version}
            </dd>
          </div>
          <div className="rounded-lg border border-kavach-border bg-kavach-bg/70 p-3">
            <dt className="text-xs text-kavach-muted">HTTP / Latency</dt>
            <dd className="mt-1 font-mono text-sm font-medium text-slate-100">
              {result.httpStatus} · {result.latencyMs} ms
            </dd>
          </div>
          <div className="rounded-lg border border-kavach-border bg-kavach-bg/70 p-3">
            <dt className="text-xs text-kavach-muted">Last checked</dt>
            <dd className="mt-1 font-mono text-sm font-medium text-slate-100">
              {formatCheckedTime(result.checkedAt)}
            </dd>
          </div>
        </dl>
      ) : null}

      {state === 'disconnected' ? (
        <div className="mt-5 rounded-lg border border-kavach-danger/30 bg-kavach-danger/5 p-4">
          <p className="text-sm font-medium text-red-300">
            Backend API is currently unreachable.
          </p>
          <p className="mt-1 text-xs leading-relaxed text-kavach-muted">
            {errorMessage ?? 'No valid response was received from the health endpoint.'}{' '}
            No simulated or cached success state is shown.
          </p>
          <div className="mt-3 flex items-start gap-2 rounded-md border border-kavach-border bg-kavach-bg px-3 py-2 font-mono text-xs text-slate-300">
            <Terminal className="mt-0.5 h-3.5 w-3.5 shrink-0 text-kavach-muted" aria-hidden="true" />
            <span>cd backend &amp;&amp; uvicorn app.main:app --reload</span>
          </div>
        </div>
      ) : null}
    </section>
  );
}

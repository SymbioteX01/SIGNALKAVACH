import { AlertCircle, CheckCircle2, Loader2, RefreshCw, Terminal } from 'lucide-react';
import type { BackendHealthQueryView } from '../services/healthService';
import { PulseBeacon } from './ui/PulseBeacon';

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

  const toneClass =
    state === 'connected'
      ? 'border-kavach-emerald/45 text-kavach-emerald'
      : state === 'checking'
        ? 'border-kavach-amber/45 text-kavach-amber'
        : 'border-kavach-danger/45 text-kavach-danger';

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
      className="border border-white/15 bg-kavach-obsidian/90"
    >
      <div className="flex flex-col gap-4 border-b border-white/15 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <PulseBeacon
              tone={state === 'connected' ? 'emerald' : state === 'checking' ? 'amber' : 'danger'}
              ring={state === 'connected'}
            />
            <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-kavach-text">
              Backend Connectivity
            </h2>
          </div>
          <p className="mt-1.5 text-xs text-kavach-muted">
            Live probe to{' '}
            <code className="border border-white/15 bg-kavach-panel px-1.5 py-0.5 font-mono text-[11px] text-kavach-text">
              GET {endpointPath}
            </code>
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span
            data-testid="health-status-badge"
            className={`inline-flex items-center gap-1.5 border bg-kavach-panel px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] ${toneClass}`}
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
            className="kavach-btn-secondary py-1.5"
          >
            <RefreshCw
              className={`h-3 w-3 ${isChecking ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{state === 'disconnected' ? 'Retry connection' : 'Check again'}</span>
          </button>
        </div>
      </div>

      {state === 'checking' ? (
        <div className="p-5 text-xs text-kavach-muted">
          Checking backend connectivity against the configured FastAPI service...
        </div>
      ) : null}

      {state === 'connected' && result ? (
        <dl className="grid grid-cols-1 divide-y divide-white/15 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
          <div className="p-4">
            <dt className="text-[10px] font-semibold uppercase tracking-[0.14em] text-kavach-muted">
              Service
            </dt>
            <dd className="mt-1.5 break-all font-mono text-sm text-kavach-text">
              {result.payload.service}
            </dd>
          </div>
          <div className="border-t border-white/15 p-4 sm:border-l sm:border-t-0">
            <dt className="text-[10px] font-semibold uppercase tracking-[0.14em] text-kavach-muted">
              Version
            </dt>
            <dd className="mt-1.5 font-mono text-sm text-kavach-emerald">
              v{result.payload.version}
            </dd>
          </div>
          <div className="border-t border-white/15 p-4 lg:border-t-0">
            <dt className="text-[10px] font-semibold uppercase tracking-[0.14em] text-kavach-muted">
              HTTP / Latency
            </dt>
            <dd className="mt-1.5 font-mono text-sm text-kavach-text">
              {result.httpStatus} · {result.latencyMs} ms
            </dd>
          </div>
          <div className="border-t border-white/15 p-4 sm:border-l sm:border-t-0">
            <dt className="text-[10px] font-semibold uppercase tracking-[0.14em] text-kavach-muted">
              Last Checked
            </dt>
            <dd className="mt-1.5 font-mono text-sm text-kavach-text">
              {formatCheckedTime(result.checkedAt)}
            </dd>
          </div>
        </dl>
      ) : null}

      {state === 'disconnected' ? (
        <div className="space-y-3 bg-kavach-danger/5 p-5">
          <p className="text-sm font-medium text-red-300">
            Backend API is currently unreachable.
          </p>
          <p className="text-xs leading-relaxed text-kavach-muted">
            {errorMessage ?? 'No valid response was received from the health endpoint.'}{' '}
            No simulated or cached success state is shown.
          </p>
          <div className="flex items-start gap-2 border border-white/15 bg-kavach-obsidian px-3 py-2 font-mono text-xs text-slate-300">
            <Terminal className="mt-0.5 h-3.5 w-3.5 shrink-0 text-kavach-muted" aria-hidden="true" />
            <span>cd backend ; .\.venv\Scripts\python.exe -m uvicorn app.main:app --reload</span>
          </div>
        </div>
      ) : null}
    </section>
  );
}

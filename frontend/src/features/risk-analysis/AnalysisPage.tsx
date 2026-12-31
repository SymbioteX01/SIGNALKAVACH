import { useQuery } from '@tanstack/react-query';
import { BarChart3, ShieldAlert } from 'lucide-react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { EmptyState } from '../../components/ui/EmptyState';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { fetchScanById, fetchScans } from '../../services/kavachApi';
import type { BackendScanResponse } from '../../types/api';

interface LocationState {
  scanResult?: BackendScanResponse;
}

export function AnalysisPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const passedScan = (location.state as LocationState | null)?.scanResult ?? null;

  const scanQuery = useQuery({
    queryKey: ['scans', id ?? 'latest'],
    queryFn: async () => {
      if (id) return fetchScanById(id);
      const list = await fetchScans();
      return list[0] ?? null;
    },
    enabled: !passedScan,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const scan = passedScan ?? scanQuery.data ?? null;

  if (!scan && scanQuery.isPending) {
    return (
      <div className="sk-card p-10 text-center text-sm text-ink-muted">
        Loading analysis result...
      </div>
    );
  }

  if (!scan) {
    return (
      <div className="space-y-6">
        <SectionHeader
          icon={<BarChart3 className="h-4 w-4" aria-hidden="true" />}
          title="No result yet"
          subtitle="Check a suspicious message, link, QR code or screenshot first."
        />
        <EmptyState
          title={scanQuery.isError ? 'Server offline' : 'Nothing checked yet'}
          description={
            scanQuery.isError
              ? 'Start the FastAPI backend to load saved results.'
              : 'Once you check something, the risk score and warning signs appear here.'
          }
          action={
            <Link to="/check" className="sk-btn-primary">
              Check before you pay
            </Link>
          }
        />
      </div>
    );
  }

  const { assessment, explanation } = scan;
  const isDanger = assessment.risk_level === 'CRITICAL' || assessment.risk_level === 'HIGH';
  const isWarn = assessment.risk_level === 'MEDIUM';

  const heading =
    assessment.risk_level === 'CRITICAL'
      ? 'Danger: do not pay'
      : assessment.risk_level === 'HIGH'
        ? 'High risk: pause and check'
        : isWarn
          ? 'Be careful: verify first'
          : 'Low risk indicators';

  const bannerBg = isDanger
    ? 'bg-tone-danger-bg border-rose-200 text-tone-danger'
    : isWarn
      ? 'bg-tone-warn-bg border-amber-200 text-tone-warn'
      : 'bg-tone-safe-bg border-emerald-200 text-tone-safe';

  const scoreColor = isDanger
    ? 'text-tone-danger'
    : isWarn
      ? 'text-tone-warn'
      : 'text-tone-safe';

  const barColor = isDanger ? 'bg-tone-danger' : isWarn ? 'bg-amber-600' : 'bg-tone-safe';

  return (
    <div className="space-y-6">
      <SectionHeader
        icon={<BarChart3 className="h-4 w-4" aria-hidden="true" />}
        title={heading}
        subtitle="The score adds up warning signs from fixed safety rules. It is not a probability."
        action={
          <StatusBadge
            label={`${explanation.provider} · ${explanation.ai_status}`}
            tone={explanation.provider === 'claude' ? 'emerald' : 'neutral'}
          />
        }
      />

      {scan.metadata.ocr_status === 'unavailable' && scan.metadata.ocr_note ? (
        <div className="rounded-xl border border-amber-200 bg-tone-warn-bg p-4 text-xs font-medium text-tone-warn">
          {scan.metadata.ocr_note}
        </div>
      ) : null}

      {/* Threat found soft tinted alert banner matching PDF Page 3 */}
      <section className={`flex items-center gap-4 rounded-2xl border p-5 ${bannerBg}`}>
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white shadow-sm">
          <ShieldAlert className="h-6 w-6" aria-hidden="true" />
        </div>
        <div>
          <h2 className="text-base font-bold text-ink-primary">
            {isDanger ? 'Threat found' : isWarn ? 'Caution advised' : 'No strong warning signs found'}
          </h2>
          <p className="mt-0.5 text-sm text-ink-body">{explanation.content.plain_summary}</p>
        </div>
      </section>

      {/* Risk score + Why this looks unsafe matching PDF Page 3 */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
        <section className="sk-card p-6 lg:col-span-2">
          <h2 className="text-sm font-bold text-ink-primary">Risk score</h2>
          <p className={`mt-4 text-5xl font-extrabold tracking-tight tabular-nums ${scoreColor}`}>
            {assessment.risk_score}
            <span className="ml-1.5 text-lg font-semibold text-ink-muted">/ 100</span>
          </p>
          <div className="mt-5 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className={`h-full rounded-full ${barColor}`}
              style={{ width: `${assessment.risk_score}%` }}
            />
          </div>
          <p className="mt-3 text-xs text-ink-muted">
            Based on fixed safety rules (v{assessment.rule_version}).
          </p>
        </section>

        <section className="sk-card p-6 lg:col-span-3">
          <h2 className="text-sm font-bold text-ink-primary">Why this looks unsafe</h2>
          {assessment.contributions.length === 0 ? (
            <p className="mt-4 text-sm text-ink-muted">
              No configured safety rules matched this input. Always confirm unfamiliar senders independently.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-surface-divider">
              {assessment.contributions.map((ind) => (
                <li
                  key={ind.indicator_id}
                  className="flex items-start justify-between gap-4 py-3.5"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-ink-primary">
                      “{ind.matched_evidence}”
                    </p>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      {ind.description}
                      {ind.capped ? ' (category capped)' : ''}
                    </p>
                  </div>
                  <StatusBadge
                    label={`+${ind.applied_contribution}`}
                    tone={
                      ind.severity === 'CRITICAL' || ind.severity === 'HIGH'
                        ? 'danger'
                        : ind.severity === 'MEDIUM'
                          ? 'amber'
                          : 'emerald'
                    }
                  />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* What to do now matching PDF Page 3 */}
      <section className="sk-card p-6">
        <h2 className="text-base font-bold text-ink-primary">What to do now</h2>
        <ul className="mt-2 space-y-1.5 text-sm text-ink-body">
          {explanation.content.recommended_steps.map((step) => (
            <li key={step}>• {step}</li>
          ))}
        </ul>

        {explanation.content.cannot_determine.length > 0 ? (
          <p className="mt-3 text-xs text-ink-muted">
            What cannot be confirmed: {explanation.content.cannot_determine.join(' ')}
          </p>
        ) : null}

        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => navigate('/protection', { state: { scanResult: scan } })}
            className="sk-btn-primary"
          >
            See payment warning
          </button>
          <button
            type="button"
            onClick={() =>
              navigate('/incidents', {
                state: {
                  prefillIncident: {
                    title: `${scan.input_type.toUpperCase()} alert (${assessment.risk_level})`,
                    severity: assessment.risk_level,
                    summary: explanation.content.plain_summary,
                    related_scan_id: scan.id ?? null,
                  },
                },
              })
            }
            className="sk-btn-secondary"
          >
            Report this
          </button>
        </div>
      </section>
    </div>
  );
}

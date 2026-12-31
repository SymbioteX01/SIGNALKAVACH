import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, ArrowRight, ShieldAlert } from 'lucide-react';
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
      if (id) {
        return fetchScanById(id);
      }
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
      <div className="border border-white/15 bg-kavach-obsidian p-10 text-center text-xs text-kavach-muted">
        Loading analysis result...
      </div>
    );
  }

  if (!scan) {
    return (
      <div className="space-y-8">
        <SectionHeader
          index="03"
          eyebrow="Scan Analysis"
          title="No scan selected yet"
          subtitle="Submit a message, link, QR code, or screenshot to inspect explainable risk findings."
        />
        <EmptyState
          title={scanQuery.isError ? 'Unable to load analysis' : 'No saved scans found'}
          description={
            scanQuery.isError
              ? 'Ensure the FastAPI backend is running to retrieve stored scan analyses.'
              : 'Run your first check in the Threat Scanner to see indicator weights and plain-language explanations.'
          }
          action={
            <Link to="/check" className="kavach-btn-primary">
              <span>Open Threat Scanner</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          }
        />
      </div>
    );
  }

  const { assessment, explanation } = scan;
  const toneClass =
    assessment.risk_level === 'CRITICAL' || assessment.risk_level === 'HIGH'
      ? 'text-kavach-danger border-kavach-danger/50 bg-kavach-danger/5'
      : assessment.risk_level === 'MEDIUM'
        ? 'text-kavach-amber border-kavach-amber/50 bg-kavach-amber/5'
        : 'text-kavach-emerald border-kavach-emerald/50 bg-kavach-emerald/5';

  const barColor =
    assessment.risk_level === 'CRITICAL' || assessment.risk_level === 'HIGH'
      ? 'bg-kavach-danger'
      : assessment.risk_level === 'MEDIUM'
        ? 'bg-kavach-amber'
        : 'bg-kavach-emerald';

  return (
    <div className="space-y-8">
      <SectionHeader
        index="03"
        eyebrow="Scan Analysis"
        title={
          assessment.risk_level === 'CRITICAL'
            ? 'Danger: do not pay'
            : assessment.risk_level === 'HIGH'
              ? 'High risk: pause and verify'
              : assessment.risk_level === 'MEDIUM'
                ? 'Caution: verify recipient'
                : 'Low indicator count'
        }
        subtitle="The score adds up capped deterministic rule weights. It is not a statistical probability of fraud."
        action={
          <StatusBadge
            label={`${explanation.provider} · ${explanation.ai_status}`}
            tone={explanation.provider === 'claude' ? 'emerald' : 'outline'}
          />
        }
      />

      {scan.metadata.ocr_status === 'unavailable' && scan.metadata.ocr_note ? (
        <div className="border border-kavach-amber/40 bg-kavach-amber/5 p-4 text-xs text-amber-200">
          {scan.metadata.ocr_note}
        </div>
      ) : null}

      <div className={`flex items-start gap-4 border p-5 ${toneClass}`}>
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.12em]">
            {assessment.risk_level} ({assessment.risk_score} / 100)
          </p>
          <p className="mt-1 text-xs leading-relaxed text-kavach-text/90">
            {explanation.content.plain_summary}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-px border border-white/15 bg-white/15 lg:grid-cols-3">
        <div className="bg-kavach-obsidian p-6">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-kavach-muted">
            Additive Risk Score
          </p>
          <p className="mt-4 font-display text-6xl font-bold tracking-tight tabular-nums text-kavach-text">
            {assessment.risk_score}
            <span className="ml-1 text-xl font-normal text-kavach-muted">/ 100</span>
          </p>
          <div className="mt-5 h-1.5 w-full bg-white/10">
            <div className={`h-full ${barColor}`} style={{ width: `${assessment.risk_score}%` }} />
          </div>
          <p className="mt-3 text-[11px] text-kavach-muted">
            Authority: <code className="font-mono text-kavach-text">{assessment.scoring_authority}</code>
            <br />
            Rules: v{assessment.rule_version} · Model: v{assessment.risk_model_version}
          </p>
        </div>

        <div className="bg-kavach-obsidian p-6 lg:col-span-2">
          <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-kavach-text">
            Matched Evidence Indicators
          </h2>
          {assessment.contributions.length === 0 ? (
            <p className="mt-4 text-xs text-kavach-muted">
              No configured detection rules matched this submission.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-white/10">
              {assessment.contributions.map((ind) => (
                <li
                  key={ind.indicator_id}
                  className="flex flex-col gap-2 py-4 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div>
                    <p className="text-sm font-medium text-kavach-text">{ind.description}</p>
                    <p className="mt-1 font-mono text-xs text-kavach-muted">
                      {ind.indicator_id} · “{ind.matched_evidence}”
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
        </div>
      </div>

      <div className="grid grid-cols-1 gap-px border border-white/15 bg-white/15 lg:grid-cols-2">
        <div className="bg-kavach-obsidian p-6">
          <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-kavach-text">
            What Cannot Be Determined
          </h2>
          <ul className="mt-3 space-y-2 text-xs leading-relaxed text-kavach-muted">
            {explanation.content.cannot_determine.map((item) => (
              <li key={item} className="flex gap-2">
                <span className="text-kavach-amber">—</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
          {explanation.fallback_reason ? (
            <p className="mt-4 border-t border-white/15 pt-3 text-[11px] text-kavach-muted">
              Explanation source note: {explanation.fallback_reason}
            </p>
          ) : null}
        </div>

        <div className="bg-kavach-obsidian p-6">
          <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-kavach-text">
            Recommended Next Steps
          </h2>
          <ul className="mt-3 space-y-2 text-xs leading-relaxed text-kavach-muted">
            {explanation.content.recommended_steps.map((step) => (
              <li key={step} className="flex gap-2">
                <span className="text-kavach-emerald">—</span>
                <span>{step}</span>
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => navigate('/protection', { state: { scanResult: scan } })}
              className="kavach-btn-primary"
            >
              <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Open payment warning</span>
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
              className="kavach-btn-secondary"
            >
              <span>Report this</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

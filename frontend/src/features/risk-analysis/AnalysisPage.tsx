import { AlertTriangle, ArrowRight, ShieldAlert } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { DEMO_SCANS } from '../../lib/demoData';

export function AnalysisPage() {
  const { id } = useParams<{ id: string }>();
  const scan = DEMO_SCANS.find((item) => item.id === id) ?? DEMO_SCANS[0];

  if (!scan) {
    return null;
  }

  const toneClass =
    scan.riskLevel === 'CRITICAL' || scan.riskLevel === 'HIGH'
      ? 'text-kavach-danger border-kavach-danger/50 bg-kavach-danger/5'
      : scan.riskLevel === 'MEDIUM'
        ? 'text-kavach-amber border-kavach-amber/50 bg-kavach-amber/5'
        : 'text-kavach-emerald border-kavach-emerald/50 bg-kavach-emerald/5';

  const barColor =
    scan.riskLevel === 'CRITICAL' || scan.riskLevel === 'HIGH'
      ? 'bg-kavach-danger'
      : scan.riskLevel === 'MEDIUM'
        ? 'bg-kavach-amber'
        : 'bg-kavach-emerald';

  return (
    <div className="space-y-8">
      <SectionHeader
        index="03"
        eyebrow="Scan Analysis"
        title={scan.title}
        subtitle="Illustrative preview result — not a live scan. The score adds up weighted warning indicators; it is not a probability of fraud."
        action={<StatusBadge label="Sample preview" tone="amber" />}
      />

      {/* Verdict banner */}
      <div className={`flex items-start gap-4 border p-5 ${toneClass}`}>
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.12em]">
            {scan.riskLevel === 'CRITICAL'
              ? 'Danger: do not pay'
              : scan.riskLevel === 'HIGH'
                ? 'High risk: pause and verify'
                : scan.riskLevel === 'MEDIUM'
                  ? 'Caution: double-check recipient'
                  : 'Low indicator count'}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-kavach-text/85">{scan.summary}</p>
        </div>
      </div>

      {/* Oversized score cell + evidence breakdown */}
      <div className="grid grid-cols-1 gap-px border border-white/15 bg-white/15 lg:grid-cols-3">
        <div className="bg-kavach-obsidian p-6">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-kavach-muted">
            Additive Risk Score
          </p>
          <p className="mt-4 font-display text-6xl font-bold tracking-tight tabular-nums text-kavach-text">
            {scan.riskScore}
            <span className="ml-1 text-xl font-normal text-kavach-muted">/ 100</span>
          </p>
          <div className="mt-5 h-1.5 w-full bg-white/10">
            <div className={`h-full ${barColor}`} style={{ width: `${scan.riskScore}%` }} />
          </div>
          <p className="mt-3 text-[11px] text-kavach-muted">
            Classification: <span className="text-kavach-text">{scan.riskLevel}</span> · Rule version:{' '}
            <code className="font-mono">{scan.indicators[0]?.rule_version ?? 'preview'}</code>
          </p>
        </div>

        <div className="bg-kavach-obsidian p-6 lg:col-span-2">
          <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-kavach-text">
            Why This Looks Unsafe
          </h2>
          <ul className="mt-4 divide-y divide-white/10">
            {scan.indicators.map((ind) => (
              <li key={ind.indicator_id} className="flex flex-col gap-2 py-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-sm font-medium text-kavach-text">{ind.description}</p>
                  <p className="mt-1 font-mono text-xs text-kavach-muted">
                    Evidence: “{ind.matched_evidence}” · {ind.category}
                  </p>
                </div>
                <StatusBadge
                  label={`+${ind.contribution}`}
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
        </div>
      </div>

      {/* Explanation + Next Actions */}
      <div className="grid grid-cols-1 gap-px border border-white/15 bg-white/15 lg:grid-cols-2">
        <div className="bg-kavach-obsidian p-6">
          <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-kavach-text">
            Plain-Language Explanation
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-kavach-muted">{scan.explanation}</p>
        </div>

        <div className="bg-kavach-obsidian p-6">
          <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-kavach-text">
            What To Do Now
          </h2>
          <ul className="mt-3 space-y-2 text-xs leading-relaxed text-kavach-muted">
            {scan.recommendedActions.map((step) => (
              <li key={step} className="flex gap-2">
                <span className="text-kavach-emerald">—</span>
                <span>{step}</span>
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/protection" className="kavach-btn-primary">
              <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
              <span>See payment warning</span>
            </Link>
            <Link to="/incidents" className="kavach-btn-secondary">
              <span>Report this</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

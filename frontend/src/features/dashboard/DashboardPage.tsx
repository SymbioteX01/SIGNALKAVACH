import { useQuery } from '@tanstack/react-query';
import { ArrowRight, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { HealthStatusCard } from '../../components/HealthStatusCard';
import { EmptyState } from '../../components/ui/EmptyState';
import { MetricCell } from '../../components/ui/MetricCell';
import { PulseBeacon } from '../../components/ui/PulseBeacon';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { getAppEnv } from '../../lib/env';
import type { BackendHealthQueryView } from '../../services/healthService';
import { fetchDashboardSummary } from '../../services/kavachApi';

interface DashboardPageProps {
  health: BackendHealthQueryView;
}

export function DashboardPage({ health }: DashboardPageProps) {
  const { healthEndpointPath } = getAppEnv();
  const summaryQuery = useQuery({
    queryKey: ['dashboard', 'summary'],
    queryFn: fetchDashboardSummary,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const summary = summaryQuery.data;

  const riskMixRows = [
    { label: 'Critical / Danger', count: summary?.risk_mix.CRITICAL ?? 0, tone: 'danger' as const },
    { label: 'High risk', count: summary?.risk_mix.HIGH ?? 0, tone: 'danger' as const },
    { label: 'Medium / Be careful', count: summary?.risk_mix.MEDIUM ?? 0, tone: 'amber' as const },
    { label: 'Low risk', count: summary?.risk_mix.LOW ?? 0, tone: 'emerald' as const },
  ];

  const maxMix = Math.max(...riskMixRows.map((r) => r.count), 1);

  return (
    <div className="space-y-10">
      {/* Editorial Hero */}
      <section className="relative overflow-hidden border border-white/15 bg-kavach-obsidian kavach-hero-vignette p-6 sm:p-10 lg:p-14">
        <div className="relative z-10 max-w-3xl">
          <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-kavach-muted">
            <PulseBeacon tone="emerald" ring />
            <span>Safety Operations Centre</span>
            <span className="h-px w-8 bg-white/25" aria-hidden="true" />
            <StatusBadge
              label={summary ? 'Live backend data' : summaryQuery.isError ? 'Backend offline' : 'Loading'}
              tone={summary ? 'emerald' : summaryQuery.isError ? 'danger' : 'outline'}
            />
          </div>

          <h1 className="mt-5 font-display text-3xl font-medium leading-[1.12] tracking-tight text-kavach-text sm:text-5xl">
            Stop the scam before the money moves.
          </h1>

          <p className="mt-4 max-w-xl text-sm leading-relaxed text-kavach-muted sm:text-base">
            Analyze suspicious payment messages, links, QR codes, and payment requests with
            explainable rules and structured incident reporting.{' '}
            <span className="text-kavach-text">Detect → Explain → Prevent → Respond.</span>
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link to="/check" className="kavach-btn-primary">
              <span>Check something suspicious</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <Link to="/protection" className="kavach-btn-secondary">
              <ShieldAlert className="h-3.5 w-3.5 text-kavach-amber" aria-hidden="true" />
              <span>Payment protection demo</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Architectural 4x1 hairline KPI matrix */}
      <section aria-label="Overview metrics">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-kavach-muted">
            01 — Threat Overview
          </span>
          <span className="text-[11px] text-kavach-muted">
            {summary ? 'Persisted SQLite records' : summaryQuery.isError ? 'Unavailable while backend offline' : 'Syncing...'}
          </span>
        </div>

        <div className="grid grid-cols-1 divide-y divide-white/15 border border-white/15 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
          <MetricCell
            index="01 / SCANS"
            value={summary ? summary.total_scans : '—'}
            label="Total scans"
            sublabel="Messages, links, QR and images"
          />
          <div className="border-t border-white/15 sm:border-l sm:border-t-0">
            <MetricCell
              index="02 / ELEVATED"
              value={summary ? summary.high_risk_findings : '—'}
              label="High-risk findings"
              sublabel="Pause and verify before paying"
              tone="amber"
            />
          </div>
          <div className="border-t border-white/15 lg:border-t-0">
            <MetricCell
              index="03 / CRITICAL"
              value={summary ? summary.critical_risk_findings : '—'}
              label="Critical-risk findings"
              sublabel="Strong scam indicators detected"
              tone="danger"
            />
          </div>
          <div className="border-t border-white/15 sm:border-l sm:border-t-0">
            <MetricCell
              index="04 / REPORTS"
              value={summary ? summary.reported_incidents : '—'}
              label="Reported incidents"
              sublabel={`${summary ? summary.open_incidents : 0} open case(s)`}
              tone="emerald"
            />
          </div>
        </div>
      </section>

      <HealthStatusCard health={health} endpointPath={healthEndpointPath} />

      {/* Recent Incidents + Recent Scans */}
      <section className="grid grid-cols-1 gap-px border border-white/15 bg-white/15 lg:grid-cols-2">
        <div className="bg-kavach-obsidian p-6">
          <div className="flex items-center justify-between border-b border-white/15 pb-3">
            <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-kavach-text">
              Recent Incidents
            </h2>
            <Link
              to="/incidents"
              className="text-[11px] uppercase tracking-[0.12em] text-kavach-muted hover:text-kavach-emerald"
            >
              View all
            </Link>
          </div>
          {summary && summary.recent_incidents.length > 0 ? (
            <ul className="divide-y divide-white/10">
              {summary.recent_incidents.map((inc) => (
                <li key={inc.id} className="flex items-center justify-between gap-4 py-4">
                  <Link to={`/incidents/${inc.id}`} className="group min-w-0">
                    <p className="truncate text-sm text-kavach-text group-hover:text-kavach-emerald">
                      {inc.reference}: {inc.title}
                    </p>
                    <p className="mt-0.5 text-xs text-kavach-muted">
                      {inc.amount_label ? `${inc.amount_label} · ` : ''}
                      {inc.category}
                    </p>
                  </Link>
                  <StatusBadge
                    label={inc.status.replace('_', ' ')}
                    tone={
                      inc.status === 'ACTION_REQUIRED'
                        ? 'danger'
                        : inc.status === 'RESOLVED' || inc.status === 'CLOSED'
                          ? 'emerald'
                          : 'amber'
                    }
                  />
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-4">
              <EmptyState
                title={summaryQuery.isError ? 'Backend offline' : 'No incidents logged yet'}
                description={
                  summaryQuery.isError
                    ? 'Start the FastAPI backend to load live incident records.'
                    : 'Suspected fraud reports you log will appear here.'
                }
                action={
                  <Link to="/incidents" className="kavach-btn-secondary">
                    Open reports
                  </Link>
                }
              />
            </div>
          )}
        </div>

        <div className="bg-kavach-obsidian p-6">
          <div className="flex items-center justify-between border-b border-white/15 pb-3">
            <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-kavach-text">
              Recently Checked
            </h2>
            <Link
              to="/check"
              className="text-[11px] uppercase tracking-[0.12em] text-kavach-muted hover:text-kavach-emerald"
            >
              New check
            </Link>
          </div>
          {summary && summary.recent_scans.length > 0 ? (
            <ul className="divide-y divide-white/10">
              {summary.recent_scans.map((scan) => (
                <li key={scan.id ?? scan.normalized_text} className="flex items-center justify-between gap-4 py-4">
                  <Link
                    to={scan.id ? `/analysis/${scan.id}` : '/analysis'}
                    className="group min-w-0"
                  >
                    <p className="truncate text-sm text-kavach-text group-hover:text-kavach-emerald">
                      {scan.normalized_text.slice(0, 64) || `${scan.input_type.toUpperCase()} scan`}
                    </p>
                    <p className="mt-0.5 text-xs uppercase tracking-[0.08em] text-kavach-muted">
                      {scan.input_type}
                    </p>
                  </Link>
                  <StatusBadge
                    label={`${scan.assessment.risk_level} · ${scan.assessment.risk_score}`}
                    tone={
                      scan.assessment.risk_level === 'CRITICAL' || scan.assessment.risk_level === 'HIGH'
                        ? 'danger'
                        : scan.assessment.risk_level === 'MEDIUM'
                          ? 'amber'
                          : 'emerald'
                    }
                  />
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-4">
              <EmptyState
                title={summaryQuery.isError ? 'Backend offline' : 'No scans yet'}
                description={
                  summaryQuery.isError
                    ? 'Start FastAPI to load persisted scan results.'
                    : 'Run your first text, URL, QR, or screenshot check to populate metrics.'
                }
                action={
                  <Link to="/check" className="kavach-btn-primary">
                    Check now
                  </Link>
                }
              />
            </div>
          )}
        </div>
      </section>

      {/* Live Risk Mix */}
      <section className="border border-white/15 bg-kavach-obsidian p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-kavach-text">
            Risk Mix Breakdown
          </h2>
          <span className="text-[11px] text-kavach-muted">
            Additive rule scores — never probabilities
          </span>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-4">
          {riskMixRows.map((row) => {
            const widthPct = summary && summary.total_scans > 0 ? Math.round((row.count / maxMix) * 100) : 0;
            const barCls =
              row.tone === 'danger'
                ? 'bg-kavach-danger'
                : row.tone === 'amber'
                  ? 'bg-kavach-amber'
                  : 'bg-kavach-emerald';
            return (
              <div key={row.label} className="border border-white/15 bg-kavach-bg p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-kavach-muted">{row.label}</span>
                  <StatusBadge label={String(row.count)} tone={row.tone} />
                </div>
                <div className="mt-3 h-1.5 w-full bg-white/10">
                  <div className={`h-full ${barCls}`} style={{ width: `${widthPct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

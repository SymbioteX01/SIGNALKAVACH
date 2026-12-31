import { ArrowRight, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { HealthStatusCard } from '../../components/HealthStatusCard';
import { MetricCell } from '../../components/ui/MetricCell';
import { PulseBeacon } from '../../components/ui/PulseBeacon';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { DEMO_INCIDENTS, DEMO_SCANS, DEMO_WEEKLY_ACTIVITY } from '../../lib/demoData';
import { getAppEnv } from '../../lib/env';
import type { BackendHealthQueryView } from '../../services/healthService';

interface DashboardPageProps {
  health: BackendHealthQueryView;
}

const RISK_MIX = [
  { label: 'Critical / Danger', count: 1, tone: 'danger' as const },
  { label: 'Medium / Be careful', count: 1, tone: 'amber' as const },
  { label: 'Low risk', count: 1, tone: 'emerald' as const },
];

export function DashboardPage({ health }: DashboardPageProps) {
  const { healthEndpointPath } = getAppEnv();
  const maxBar = Math.max(...DEMO_WEEKLY_ACTIVITY.map((d) => d.count), 1);
  const highOrCriticalCount = DEMO_SCANS.filter(
    (s) => s.riskLevel === 'HIGH' || s.riskLevel === 'CRITICAL',
  ).length;
  const criticalCount = DEMO_SCANS.filter((s) => s.riskLevel === 'CRITICAL').length;
  const openIncidents = DEMO_INCIDENTS.filter(
    (i) => i.status !== 'CLOSED' && i.status !== 'RESOLVED',
  );

  return (
    <div className="space-y-10">
      {/* Dramatic Editorial Hero fused with Safety Centre utility */}
      <section className="relative overflow-hidden border border-white/15 bg-kavach-obsidian kavach-hero-vignette p-6 sm:p-10 lg:p-14">
        <div className="relative z-10 max-w-3xl">
          <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-kavach-muted">
            <PulseBeacon tone="emerald" ring />
            <span>Safety Operations Centre</span>
            <span className="h-px w-8 bg-white/25" aria-hidden="true" />
            <StatusBadge label="Sample preview data" tone="amber" />
          </div>

          <h1 className="mt-5 font-display text-3xl font-medium leading-[1.12] tracking-tight text-kavach-text sm:text-5xl">
            Stop the scam before the money moves.
          </h1>

          <p className="mt-4 max-w-xl text-sm leading-relaxed text-kavach-muted sm:text-base">
            Check suspicious messages, links, QR codes, and payment requests before taking
            action. Workflow: <span className="text-kavach-text">Detect → Explain → Prevent → Respond.</span>
          </p>

          <p className="mt-3 text-xs text-amber-300/90">
            Dashboard counts below are clearly labelled synthetic preview records for Mission 02.
            Live scanning and database persistence begin in Missions 03–08.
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
      <section aria-label="Overview metrics (sample preview)">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-kavach-muted">
            01 — Threat Overview (Sample Data)
          </span>
          <span className="text-[11px] text-kavach-muted">Not real user activity</span>
        </div>

        <div className="grid grid-cols-1 divide-y divide-white/15 border border-white/15 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
          <MetricCell
            index="01 / SCANS"
            value={DEMO_SCANS.length}
            label="Total scans"
            sublabel="Preview messages, links and QR"
          />
          <div className="border-t border-white/15 sm:border-l sm:border-t-0">
            <MetricCell
              index="02 / ELEVATED"
              value={highOrCriticalCount}
              label="High-risk findings"
              sublabel="Do not pay without verifying"
              tone="amber"
            />
          </div>
          <div className="border-t border-white/15 lg:border-t-0">
            <MetricCell
              index="03 / CRITICAL"
              value={criticalCount}
              label="Critical-risk findings"
              sublabel="Immediate pause recommended"
              tone="danger"
            />
          </div>
          <div className="border-t border-white/15 sm:border-l sm:border-t-0">
            <MetricCell
              index="04 / REPORTS"
              value={openIncidents.length}
              label="Reported incidents"
              sublabel="Open sample cases awaiting action"
              tone="emerald"
            />
          </div>
        </div>
      </section>

      {/* Live backend health */}
      <HealthStatusCard health={health} endpointPath={healthEndpointPath} />

      {/* Editorial split: Do this next + Recently checked */}
      <section className="grid grid-cols-1 gap-px border border-white/15 bg-white/15 lg:grid-cols-2">
        <div className="bg-kavach-obsidian p-6">
          <div className="flex items-center justify-between border-b border-white/15 pb-3">
            <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-kavach-text">
              Do This Next
            </h2>
            <Link
              to="/incidents"
              className="text-[11px] uppercase tracking-[0.12em] text-kavach-muted hover:text-kavach-emerald"
            >
              View reports
            </Link>
          </div>
          <ul className="divide-y divide-white/10">
            {openIncidents.map((inc) => (
              <li key={inc.id} className="flex items-center justify-between gap-4 py-4">
                <Link to={`/incidents/${inc.id}`} className="group min-w-0">
                  <p className="truncate text-sm text-kavach-text group-hover:text-kavach-emerald">
                    {inc.reference}: {inc.title}
                  </p>
                  <p className="mt-0.5 text-xs text-kavach-muted">
                    {inc.amountLabel ? `${inc.amountLabel} · ` : ''}
                    {inc.category} (sample)
                  </p>
                </Link>
                <StatusBadge
                  label={inc.status === 'ACTION_REQUIRED' ? 'Urgent' : 'Open'}
                  tone={inc.status === 'ACTION_REQUIRED' ? 'danger' : 'amber'}
                />
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-kavach-obsidian p-6">
          <div className="flex items-center justify-between border-b border-white/15 pb-3">
            <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-kavach-text">
              Recently Checked
            </h2>
            <Link
              to="/analysis"
              className="text-[11px] uppercase tracking-[0.12em] text-kavach-muted hover:text-kavach-emerald"
            >
              Inspect latest
            </Link>
          </div>
          <ul className="divide-y divide-white/10">
            {DEMO_SCANS.map((scan) => (
              <li key={scan.id} className="flex items-center justify-between gap-4 py-4">
                <Link to={`/analysis/${scan.id}`} className="group min-w-0">
                  <p className="truncate text-sm text-kavach-text group-hover:text-kavach-emerald">
                    {scan.title}
                  </p>
                  <p className="mt-0.5 text-xs uppercase tracking-[0.08em] text-kavach-muted">
                    {scan.inputType} · preview
                  </p>
                </Link>
                <StatusBadge
                  label={`${scan.riskLevel} · ${scan.riskScore}`}
                  tone={
                    scan.riskLevel === 'CRITICAL' || scan.riskLevel === 'HIGH'
                      ? 'danger'
                      : scan.riskLevel === 'MEDIUM'
                        ? 'amber'
                        : 'emerald'
                  }
                />
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Activity + Risk mix */}
      <section className="grid grid-cols-1 gap-px border border-white/15 bg-white/15 lg:grid-cols-3">
        <div className="bg-kavach-obsidian p-6 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-kavach-text">
              Preview Activity — Last 7 Days
            </h2>
            <span className="text-[11px] font-mono text-kavach-muted">25 Dec – 31 Dec</span>
          </div>

          <div
            className="mt-8 flex h-36 items-end gap-3 border-b border-white/15 pb-3"
            role="img"
            aria-label="Sample 7-day check activity bar chart"
          >
            {DEMO_WEEKLY_ACTIVITY.map((entry) => {
              const heightPct = Math.round((entry.count / maxBar) * 100);
              return (
                <div key={entry.day} className="flex flex-1 flex-col items-center gap-2">
                  <div className="flex h-28 w-full items-end">
                    <div
                      className="w-full border border-kavach-emerald/50 bg-kavach-emerald/20 transition-all hover:bg-kavach-emerald/45"
                      style={{ height: `${heightPct}%` }}
                      title={`${entry.day} Dec: ${entry.count} sample checks`}
                    />
                  </div>
                  <span className="font-mono text-[10px] text-kavach-muted">{entry.day}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-kavach-obsidian p-6">
          <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-kavach-text">
            Risk Mix (Sample)
          </h2>
          <ul className="mt-5 divide-y divide-white/10">
            {RISK_MIX.map((row) => (
              <li key={row.label} className="flex items-center justify-between py-3.5 text-sm">
                <span className="text-kavach-muted">{row.label}</span>
                <StatusBadge label={String(row.count)} tone={row.tone} />
              </li>
            ))}
          </ul>
          <p className="mt-4 text-[11px] leading-relaxed text-kavach-muted">
            Risk scores sum calibrated indicator contributions and are never probabilities of fraud.
          </p>
        </div>
      </section>
    </div>
  );
}

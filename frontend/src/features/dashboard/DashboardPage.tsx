import { useQuery } from '@tanstack/react-query';
import { Home, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { HealthStatusCard } from '../../components/HealthStatusCard';
import { EmptyState } from '../../components/ui/EmptyState';
import { MetricCell } from '../../components/ui/MetricCell';
import { SectionHeader } from '../../components/ui/SectionHeader';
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
  const dangerousCount =
    (summary?.high_risk_findings ?? 0) + (summary?.critical_risk_findings ?? 0);

  const riskMixRows = [
    {
      label: 'Danger',
      count: (summary?.risk_mix.CRITICAL ?? 0) + (summary?.risk_mix.HIGH ?? 0),
      tone: 'danger' as const,
    },
    { label: 'Be careful', count: summary?.risk_mix.MEDIUM ?? 0, tone: 'amber' as const },
    { label: 'Low risk', count: summary?.risk_mix.LOW ?? 0, tone: 'emerald' as const },
  ];

  const barSeries = [
    { label: 'Low', value: summary?.risk_mix.LOW ?? 0 },
    { label: 'Med', value: summary?.risk_mix.MEDIUM ?? 0 },
    { label: 'High', value: summary?.risk_mix.HIGH ?? 0 },
    { label: 'Crit', value: summary?.risk_mix.CRITICAL ?? 0 },
  ];
  const maxBar = Math.max(...barSeries.map((b) => b.value), 1);

  return (
    <div className="space-y-6">
      <SectionHeader
        icon={<Home className="h-4 w-4" aria-hidden="true" />}
        title="Stop the scam before the money moves"
        subtitle={
          summary
            ? 'Live summary from your local SignalKavach database.'
            : summaryQuery.isError
              ? 'Backend is offline — live counts will appear once connected.'
              : 'Loading your safety summary...'
        }
      />

      {/* Royal indigo hero banner matching PDF Page 1 */}
      <section className="sk-banner flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:p-7">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white text-brand shadow-sm">
          <ShieldCheck className="h-7 w-7" aria-hidden="true" />
        </div>
        <div className="flex-1">
          <h2 className="text-lg font-bold text-white">Your safety centre</h2>
          <p className="mt-0.5 text-sm text-indigo-100">
            Check any message, link or QR code before you pay.
          </p>
        </div>
      </section>

      {/* 3 tinted KPI cards with top colored stripe matching PDF Page 1 */}
      <section aria-label="Overview metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCell
          label="Checked so far"
          value={summary ? summary.total_scans : '—'}
          sublabel="Messages, links and QR codes"
          tone="indigo"
        />
        <MetricCell
          label="Looked dangerous"
          value={summary ? dangerousCount : '—'}
          sublabel="Do not pay these"
          tone="danger"
        />
        <MetricCell
          label="Reports still open"
          value={summary ? summary.open_incidents : '—'}
          sublabel="Waiting for your action"
          tone="warn"
        />
      </section>

      {/* Do this next */}
      <section className="sk-card p-6">
        <h2 className="text-base font-bold text-ink-primary">Do this next</h2>
        {summary && summary.recent_incidents.length > 0 ? (
          <ul className="mt-3 divide-y divide-surface-divider">
            {summary.recent_incidents.map((inc) => (
              <li key={inc.id} className="flex items-center justify-between gap-4 py-3.5">
                <Link to={`/incidents/${inc.id}`} className="min-w-0 hover:text-brand">
                  <p className="truncate text-sm font-medium text-ink-primary hover:text-brand">
                    Report {inc.reference}: {inc.title}
                    {inc.amount_label ? ` (${inc.amount_label})` : ''}
                  </p>
                </Link>
                <StatusBadge
                  label={
                    inc.status === 'ACTION_REQUIRED'
                      ? 'Urgent'
                      : inc.status === 'CLOSED' || inc.status === 'RESOLVED'
                        ? 'Closed'
                        : 'Pending'
                  }
                  tone={
                    inc.status === 'ACTION_REQUIRED'
                      ? 'danger'
                      : inc.status === 'CLOSED' || inc.status === 'RESOLVED'
                        ? 'emerald'
                        : 'amber'
                  }
                />
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-3">
            <EmptyState
              title={summaryQuery.isError ? 'Server offline' : 'No open reports'}
              description={
                summaryQuery.isError
                  ? 'Start FastAPI to load your incident checklist.'
                  : 'Anything you report will appear here with recommended next steps.'
              }
            />
          </div>
        )}
      </section>

      {/* Recently checked + Check something suspicious */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <section className="sk-card p-6 lg:col-span-2">
          <h2 className="text-base font-bold text-ink-primary">Recently checked</h2>
          {summary && summary.recent_scans.length > 0 ? (
            <ul className="mt-3 divide-y divide-surface-divider">
              {summary.recent_scans.map((scan) => {
                const level = scan.assessment.risk_level;
                const badgeLabel =
                  level === 'CRITICAL' || level === 'HIGH'
                    ? `Danger · ${scan.assessment.risk_score}`
                    : level === 'MEDIUM'
                      ? `Be careful · ${scan.assessment.risk_score}`
                      : `Low risk · ${scan.assessment.risk_score}`;
                return (
                  <li key={scan.id ?? scan.normalized_text} className="flex items-center justify-between gap-4 py-3.5">
                    <Link
                      to={scan.id ? `/analysis/${scan.id}` : '/analysis'}
                      className="min-w-0 truncate text-sm font-medium text-ink-primary hover:text-brand"
                    >
                      {scan.normalized_text.slice(0, 58) || `${scan.input_type.toUpperCase()} scan`}
                    </Link>
                    <StatusBadge
                      label={badgeLabel}
                      tone={
                        level === 'CRITICAL' || level === 'HIGH'
                          ? 'danger'
                          : level === 'MEDIUM'
                            ? 'amber'
                            : 'emerald'
                      }
                    />
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="mt-3">
              <EmptyState
                title={summaryQuery.isError ? 'Server offline' : 'No checks yet'}
                description="Run a message, link, QR, or screenshot check to see results here."
              />
            </div>
          )}
        </section>

        <section className="sk-card flex flex-col justify-between p-6">
          <div>
            <h2 className="text-base font-bold text-ink-primary">Check something suspicious</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              Paste a message, link or UPI ID, or upload a QR code before you pay.
            </p>
          </div>
          <Link to="/check" className="sk-btn-primary mt-6 w-full py-3">
            Check now
          </Link>
        </section>
      </div>

      {/* Risk bars + Risk mix matching PDF Page 1 bottom row */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <section className="sk-card p-6 lg:col-span-2">
          <h2 className="text-base font-bold text-ink-primary">Checks by risk level</h2>
          <div className="mt-6 flex h-36 items-end gap-5 px-2" role="img" aria-label="Checks grouped by risk level">
            {barSeries.map((bar) => {
              const pct = summary && summary.total_scans > 0 ? Math.max(8, Math.round((bar.value / maxBar) * 100)) : 4;
              return (
                <div key={bar.label} className="flex flex-1 flex-col items-center gap-2">
                  <div className="flex h-28 w-full items-end">
                    <div
                      className="w-full rounded-t-lg bg-brand transition-all hover:bg-brand-dark"
                      style={{ height: `${pct}%` }}
                      title={`${bar.label}: ${bar.value}`}
                    />
                  </div>
                  <span className="text-xs font-medium text-ink-muted">
                    {bar.label} ({bar.value})
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="sk-card p-6">
          <h2 className="text-base font-bold text-ink-primary">Risk mix</h2>
          <ul className="mt-4 divide-y divide-surface-divider">
            {riskMixRows.map((row) => (
              <li key={row.label} className="flex items-center justify-between py-3.5 text-sm">
                <span className="text-ink-body">{row.label}</span>
                <StatusBadge label={String(row.count)} tone={row.tone} />
              </li>
            ))}
          </ul>
        </section>
      </div>

      <HealthStatusCard health={health} endpointPath={healthEndpointPath} />
    </div>
  );
}

import { ArrowRight, Construction, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { HealthStatusCard } from '../../components/HealthStatusCard';
import { getAppEnv } from '../../lib/env';
import type { BackendHealthQueryView } from '../../services/healthService';

interface OverviewPageProps {
  health: BackendHealthQueryView;
}

const ROADMAP_MODULES = [
  {
    title: 'Suspicious Payment Analysis',
    status: 'Not built yet',
    description:
      'Inspection of payment messages, links, UPI handles, and scam indicators will be added in future missions.',
  },
  {
    title: 'QR & Screenshot Inspection',
    status: 'Not built yet',
    description:
      'Safe decoding and text inspection workflows without automatically opening untrusted links.',
  },
  {
    title: 'Pre-Payment Pause Flow',
    status: 'Not built yet',
    description:
      'User-controlled risk review reminders before proceeding with potentially unsafe transfers.',
  },
  {
    title: 'Fraud Incident Workspace',
    status: 'Not built yet',
    description:
      'Evidence logging, timeline tracking, and bank or 1930 cybercrime helpline checklists.',
  },
] as const;

export function OverviewPage({ health }: OverviewPageProps) {
  const { healthEndpointPath } = getAppEnv();

  return (
    <div className="space-y-6">
      {/* Hero / Welcome Shell */}
      <section className="rounded-xl border border-kavach-border bg-kavach-panel p-6 sm:p-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-kavach-emerald/30 bg-kavach-emerald/10 px-3 py-1 text-xs font-semibold text-kavach-emerald">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Digital Payment Fraud Prevention Platform</span>
            </div>
            <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-100 sm:text-3xl">
              Stop the scam before the money moves.
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-kavach-muted sm:text-base">
              SIGNALKAVACH is a security operations workspace designed to help users
              evaluate suspicious payment requests, understand financial threats, and
              respond to fraud incidents.
            </p>
          </div>

          <Link
            to="/status"
            className="inline-flex w-fit shrink-0 items-center gap-2 rounded-lg border border-kavach-emerald/40 bg-kavach-emerald/10 px-4 py-2.5 text-sm font-semibold text-kavach-emerald transition-colors hover:bg-kavach-emerald/20"
          >
            <span>Inspect System Status</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-6 flex items-start gap-3 rounded-lg border border-slate-700/80 bg-kavach-bg/80 p-4">
          <Construction
            className="mt-0.5 h-5 w-5 shrink-0 text-kavach-muted"
            aria-hidden="true"
          />
          <div>
            <p className="text-sm font-semibold text-slate-200">
              Under active development — Mission 01 Foundation
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-kavach-muted">
              Only the frontend shell, FastAPI backend baseline, and live health-check
              integration are active. Fraud detection, scanning, AI explanations, and
              payment interception are not implemented yet.
            </p>
          </div>
        </div>
      </section>

      {/* Live Backend Connectivity */}
      <HealthStatusCard health={health} endpointPath={healthEndpointPath} />

      {/* Honest Roadmap Preview */}
      <section aria-label="Planned platform modules">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-kavach-muted">
            Platform Roadmap (Not Yet Implemented)
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {ROADMAP_MODULES.map((item) => (
            <article
              key={item.title}
              className="rounded-xl border border-kavach-border bg-kavach-panel/80 p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-sm font-semibold text-slate-100">{item.title}</h3>
                <span className="shrink-0 rounded border border-slate-700 bg-kavach-bg px-2 py-0.5 text-[11px] font-medium text-kavach-muted">
                  {item.status}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-kavach-muted">
                {item.description}
              </p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

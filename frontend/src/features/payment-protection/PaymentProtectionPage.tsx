import { useState } from 'react';
import { CheckCircle2, ShieldAlert, ShieldCheck } from 'lucide-react';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useToast } from '../../components/ui/ToastProvider';
import { DEMO_PAYMENT_SCENARIOS } from '../../lib/demoData';

export function PaymentProtectionPage() {
  const [selectedId, setSelectedId] = useState(DEMO_PAYMENT_SCENARIOS[0]?.id ?? '');
  const [decision, setDecision] = useState<'pending' | 'cancelled' | 'continued'>('pending');
  const { notify } = useToast();

  const scenario =
    DEMO_PAYMENT_SCENARIOS.find((item) => item.id === selectedId) ??
    DEMO_PAYMENT_SCENARIOS[0];

  if (!scenario) {
    return null;
  }

  const borderTone =
    scenario.riskLevel === 'CRITICAL' || scenario.riskLevel === 'HIGH'
      ? 'border-kavach-danger/70'
      : scenario.riskLevel === 'MEDIUM'
        ? 'border-kavach-amber/70'
        : 'border-kavach-emerald/70';

  return (
    <div className="space-y-8">
      <SectionHeader
        index="04"
        eyebrow="Payment Protection"
        title="Stop and check"
        subtitle="Simulation only. No real payment is initiated, blocked, or intercepted."
        action={<StatusBadge label="Simulation only" tone="amber" />}
      />

      {/* Demo scenario selector */}
      <div className="grid grid-cols-1 gap-px border border-white/15 bg-white/15 md:grid-cols-3">
        {DEMO_PAYMENT_SCENARIOS.map((item) => {
          const active = item.id === scenario.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setSelectedId(item.id);
                setDecision('pending');
              }}
              className={`p-4 text-left transition-colors ${
                active
                  ? 'bg-kavach-text text-kavach-obsidian'
                  : 'bg-kavach-obsidian text-kavach-muted hover:bg-kavach-panel hover:text-kavach-text'
              }`}
            >
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] opacity-75">
                Demo Scenario · {item.riskLevel}
              </p>
              <p className="mt-1 text-sm font-medium">{item.label}</p>
            </button>
          );
        })}
      </div>

      {/* Dramatic framed stop-and-check panel inspired by PDF page 4 + Goonies sharp frame */}
      <section className={`mx-auto max-w-3xl border bg-kavach-obsidian p-6 sm:p-8 ${borderTone}`}>
        <div className="flex items-start gap-4 border border-white/15 bg-kavach-panel-soft p-5">
          {scenario.riskLevel === 'LOW' ? (
            <ShieldCheck className="mt-0.5 h-6 w-6 shrink-0 text-kavach-emerald" aria-hidden="true" />
          ) : (
            <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-kavach-danger" aria-hidden="true" />
          )}
          <div>
            <h2 className="font-display text-lg font-medium text-kavach-text">
              Your money has not moved
            </h2>
            <p className="mt-1 text-xs text-kavach-muted">
              Take a moment before you decide. This simulation illustrates how a pre-payment warning works.
            </p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-px border border-white/15 bg-white/15 sm:grid-cols-2">
          <div className="bg-kavach-obsidian p-4">
            <p className="text-[10px] uppercase tracking-[0.14em] text-kavach-muted">
              Simulated Amount
            </p>
            <p className="mt-1 font-display text-3xl font-bold text-kavach-text">
              {scenario.amountInr}
            </p>
          </div>
          <div className="bg-kavach-obsidian p-4">
            <p className="text-[10px] uppercase tracking-[0.14em] text-kavach-muted">
              Simulated Payee
            </p>
            <p className="mt-1 break-all font-mono text-sm text-kavach-text">
              {scenario.payee}
            </p>
          </div>
        </div>

        <p className="mt-5 border-l border-white/25 pl-4 text-xs italic leading-relaxed text-kavach-muted">
          “{scenario.contextMessage}”
        </p>

        <ul className="mt-6 divide-y divide-white/10 border-y border-white/15">
          {scenario.flags.map((flag) => (
            <li key={flag.title} className="flex items-center justify-between gap-4 py-3.5 text-sm">
              <span className="text-kavach-text">{flag.title}</span>
              <StatusBadge
                label={flag.badge}
                tone={
                  flag.tone === 'danger'
                    ? 'danger'
                    : flag.tone === 'amber'
                      ? 'amber'
                      : flag.tone === 'emerald'
                        ? 'emerald'
                        : 'outline'
                }
              />
            </li>
          ))}
        </ul>

        <p className="mt-5 text-xs leading-relaxed text-kavach-muted">{scenario.guidance}</p>

        {decision === 'pending' ? (
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => {
                setDecision('cancelled');
                notify('Simulated payment cancelled. No money moved.', 'emerald');
              }}
              className="kavach-btn-primary"
            >
              Cancel payment
            </button>
            <button
              type="button"
              onClick={() => {
                setDecision('continued');
                notify('Demo acknowledged. No real payment was executed.', 'amber');
              }}
              className="kavach-btn-secondary"
            >
              Continue demo anyway
            </button>
          </div>
        ) : (
          <div
            role="status"
            className={`mt-6 flex items-center justify-between gap-4 border p-4 text-xs ${
              decision === 'cancelled'
                ? 'border-kavach-emerald/50 bg-kavach-emerald/10 text-kavach-emerald'
                : 'border-kavach-amber/50 bg-kavach-amber/10 text-kavach-amber'
            }`}
          >
            <span className="flex items-center gap-2 font-medium">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              {decision === 'cancelled'
                ? 'Simulated payment cancelled safely. No transaction occurred.'
                : 'Demo continued by user choice. No real bank transfer was executed.'}
            </span>
            <button
              type="button"
              onClick={() => setDecision('pending')}
              className="underline hover:text-white"
            >
              Reset
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

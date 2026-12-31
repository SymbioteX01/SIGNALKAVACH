import { useState } from 'react';
import { CheckCircle2, Loader2, Shield, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useToast } from '../../components/ui/ToastProvider';
import { DEMO_PAYMENT_SCENARIOS } from '../../lib/demoData';
import { analyzeText } from '../../services/kavachApi';
import type { BackendScanResponse } from '../../types/api';

interface LocationState {
  scanResult?: BackendScanResponse;
}

export function PaymentProtectionPage() {
  const location = useLocation();
  const passedScan = (location.state as LocationState | null)?.scanResult ?? null;

  const [selectedId, setSelectedId] = useState(DEMO_PAYMENT_SCENARIOS[0]?.id ?? '');
  const [liveAnalysis, setLiveAnalysis] = useState<BackendScanResponse | null>(passedScan);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [decision, setDecision] = useState<'pending' | 'cancelled' | 'continued'>('pending');
  const { notify } = useToast();

  const scenario =
    DEMO_PAYMENT_SCENARIOS.find((item) => item.id === selectedId) ?? DEMO_PAYMENT_SCENARIOS[0]!;

  const activeLevel = liveAnalysis ? liveAnalysis.assessment.risk_level : scenario.riskLevel;
  const activeScore = liveAnalysis ? liveAnalysis.assessment.risk_score : scenario.riskScore;
  const isDanger = activeLevel === 'CRITICAL' || activeLevel === 'HIGH';
  const isWarn = activeLevel === 'MEDIUM';

  const frameBorder = isDanger
    ? 'border-[#BE123C]'
    : isWarn
      ? 'border-amber-500'
      : 'border-emerald-500';

  const innerBanner = isDanger
    ? 'bg-tone-danger-bg text-tone-danger'
    : isWarn
      ? 'bg-tone-warn-bg text-tone-warn'
      : 'bg-tone-safe-bg text-tone-safe';

  async function handleLiveAnalysis() {
    setAnalyzing(true);
    setAnalysisError(null);
    try {
      const result = await analyzeText(scenario.contextMessage);
      setLiveAnalysis(result);
      notify(
        `Live check complete (${result.assessment.risk_level} · ${result.assessment.risk_score}/100).`,
        result.assessment.risk_level === 'LOW' ? 'emerald' : 'amber',
      );
    } catch (error) {
      setAnalysisError(error instanceof Error ? error.message : 'Unable to reach backend server.');
    } finally {
      setAnalyzing(false);
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        icon={<Shield className="h-4 w-4" aria-hidden="true" />}
        title="Stop and check"
        subtitle="Simulation only. No real payment is made or intercepted."
      />

      <div className="flex flex-wrap gap-2">
        {DEMO_PAYMENT_SCENARIOS.map((item) => {
          const active = item.id === scenario.id && !passedScan;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setSelectedId(item.id);
                setLiveAnalysis(null);
                setAnalysisError(null);
                setDecision('pending');
              }}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                active
                  ? 'bg-brand text-white'
                  : 'border border-surface-border bg-white text-ink-body hover:bg-slate-50'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Centered rounded framed stop-and-check card matching PDF Page 4 */}
      <section className={`mx-auto max-w-2xl rounded-2xl border-2 bg-white p-6 shadow-card sm:p-7 ${frameBorder}`}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-bold text-ink-primary">
            {isDanger
              ? 'Pause: this request looks like a scam'
              : isWarn
                ? 'Pause: please double-check first'
                : 'Demo request: low indicator count'}
          </h2>
          <StatusBadge
            label={liveAnalysis ? `Live · ${activeScore}/100` : `Demo · ${activeScore}/100`}
            tone={liveAnalysis ? 'emerald' : 'amber'}
          />
        </div>

        <div className={`mt-4 flex items-center gap-4 rounded-xl p-4 ${innerBanner}`}>
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white shadow-sm">
            {activeLevel === 'LOW' ? (
              <ShieldCheck className="h-5 w-5 text-tone-safe" aria-hidden="true" />
            ) : (
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            )}
          </div>
          <div>
            <p className="text-base font-bold text-ink-primary">Your money has not moved</p>
            <p className="text-xs text-ink-body">Take a moment before you decide.</p>
          </div>
        </div>

        <p className="mt-5 text-sm text-ink-body">
          Paying <strong className="text-ink-primary">{scenario.amountInr}</strong> to{' '}
          <strong className="font-mono text-ink-primary">{scenario.payee}</strong>
        </p>

        <ul className="mt-4 divide-y divide-surface-divider border-t border-surface-divider">
          {liveAnalysis ? (
            liveAnalysis.assessment.contributions.length === 0 ? (
              <li className="py-3.5 text-sm text-tone-safe">
                No warning signs matched — always confirm payee details manually.
              </li>
            ) : (
              liveAnalysis.assessment.contributions.map((c) => (
                <li key={c.indicator_id} className="flex items-center justify-between gap-4 py-3.5 text-sm">
                  <span className="text-ink-primary">{c.description}</span>
                  <StatusBadge
                    label={c.severity === 'CRITICAL' || c.severity === 'HIGH' ? 'High risk' : 'Caution'}
                    tone={c.severity === 'CRITICAL' || c.severity === 'HIGH' ? 'danger' : 'amber'}
                  />
                </li>
              ))
            )
          ) : (
            scenario.flags.map((flag) => (
              <li key={flag.title} className="flex items-center justify-between gap-4 py-3.5 text-sm">
                <span className="text-ink-primary">{flag.title}</span>
                <StatusBadge
                  label={flag.badge}
                  tone={
                    flag.tone === 'danger'
                      ? 'danger'
                      : flag.tone === 'amber'
                        ? 'amber'
                        : flag.tone === 'emerald'
                          ? 'emerald'
                          : 'neutral'
                  }
                />
              </li>
            ))
          )}
        </ul>

        {analysisError ? (
          <p role="alert" className="mt-3 rounded-xl border border-rose-200 bg-tone-danger-bg px-3 py-2 text-xs text-tone-danger">
            {analysisError}
          </p>
        ) : null}

        <div className="mt-6 flex flex-wrap items-center gap-3">
          {decision === 'pending' ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setDecision('cancelled');
                  notify('Simulated payment cancelled. No money moved.', 'emerald');
                }}
                className="sk-btn-primary"
              >
                Cancel payment
              </button>
              <button
                type="button"
                onClick={() => {
                  setDecision('continued');
                  notify('Demo acknowledged. No real payment occurred.', 'amber');
                }}
                className="sk-btn-secondary"
              >
                Continue demo anyway
              </button>
            </>
          ) : null}

          <button
            type="button"
            disabled={analyzing}
            onClick={() => void handleLiveAnalysis()}
            className="sk-btn-secondary text-xs"
          >
            {analyzing ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : null}
            <span>{analyzing ? 'Checking...' : 'Run live check'}</span>
          </button>
        </div>

        {decision !== 'pending' ? (
          <div
            role="status"
            className={`mt-5 flex items-center justify-between gap-3 rounded-xl p-3.5 text-xs font-medium ${
              decision === 'cancelled'
                ? 'bg-tone-safe-bg text-tone-safe'
                : 'bg-tone-warn-bg text-tone-warn'
            }`}
          >
            <span className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              {decision === 'cancelled'
                ? 'Simulated payment cancelled safely. No transaction occurred.'
                : 'Demo continued by user choice. No real bank transfer was executed.'}
            </span>
            <button type="button" onClick={() => setDecision('pending')} className="underline">
              Reset
            </button>
          </div>
        ) : null}
      </section>
    </div>
  );
}

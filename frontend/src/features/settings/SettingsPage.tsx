import { useState, type FormEvent } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { HealthStatusCard } from '../../components/HealthStatusCard';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useToast } from '../../components/ui/ToastProvider';
import { getAppEnv } from '../../lib/env';
import type { BackendHealthQueryView } from '../../services/healthService';

interface SettingsPageProps {
  health: BackendHealthQueryView;
}

const PREFS_STORAGE_KEY = 'signalkavach.preferences.v1';

const SYSTEM_MODULES = [
  { name: 'Safety checks', status: 'Active · v1.0.0', tone: 'emerald' as const },
  { name: 'QR decoding (OpenCV)', status: 'Active', tone: 'emerald' as const },
  { name: 'Screenshot OCR (Tesseract)', status: 'Optional · Host check', tone: 'amber' as const },
  { name: 'AI explanation', status: 'Optional · Local fallback', tone: 'neutral' as const },
  { name: 'PDF reports (ReportLab)', status: 'Active', tone: 'emerald' as const },
] as const;

function loadSavedPreference(field: 'language' | 'style', fallback: string): string {
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    return typeof parsed[field] === 'string' ? parsed[field] : fallback;
  } catch {
    return fallback;
  }
}

export function SettingsPage({ health }: SettingsPageProps) {
  const env = getAppEnv();
  const { notify } = useToast();
  const [language, setLanguage] = useState(() => loadSavedPreference('language', 'English'));
  const [style, setStyle] = useState(() => loadSavedPreference('style', 'Simple'));

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify({ language, style }));
      notify('Preferences saved in this browser.', 'emerald');
    } catch {
      notify('Could not save preferences.', 'danger');
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        icon={<SlidersHorizontal className="h-4 w-4" aria-hidden="true" />}
        title="Settings and system health"
        subtitle="Preferences are stored in your browser. Server status is checked live."
      />

      {/* Preferences + App status matching PDF Page 7 */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <form onSubmit={handleSave} className="sk-card space-y-5 p-6 lg:col-span-2">
          <h2 className="text-base font-bold text-ink-primary">Preferences</h2>
          <div>
            <label htmlFor="pref-language" className="block text-sm font-medium text-ink-body">
              Language
            </label>
            <select
              id="pref-language"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-ink-primary focus:border-brand focus:outline-none"
            >
              <option value="English">English</option>
              <option value="Hindi">Hindi (planned)</option>
              <option value="Marathi">Marathi (planned)</option>
            </select>
          </div>
          <div>
            <label htmlFor="pref-style" className="block text-sm font-medium text-ink-body">
              Explanation style
            </label>
            <select
              id="pref-style"
              value={style}
              onChange={(e) => setStyle(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-ink-primary focus:border-brand focus:outline-none"
            >
              <option value="Simple">Simple</option>
              <option value="Technical">Technical</option>
            </select>
          </div>
          <button type="submit" className="sk-btn-primary w-full py-3">
            Save changes
          </button>
        </form>

        <section className="sk-card h-fit p-6">
          <h2 className="text-base font-bold text-ink-primary">App status</h2>
          <ul className="mt-3 divide-y divide-surface-divider">
            <li className="flex items-center justify-between py-3.5 text-sm">
              <span className="text-ink-body">Server</span>
              <StatusBadge
                label={
                  health.state === 'connected'
                    ? 'Connected'
                    : health.state === 'checking'
                      ? 'Checking'
                      : 'Not connected'
                }
                tone={
                  health.state === 'connected'
                    ? 'emerald'
                    : health.state === 'checking'
                      ? 'amber'
                      : 'danger'
                }
              />
            </li>
            {SYSTEM_MODULES.map((mod) => (
              <li key={mod.name} className="flex items-center justify-between gap-2 py-3.5 text-sm">
                <span className="text-ink-body">{mod.name}</span>
                <StatusBadge label={mod.status} tone={mod.tone} />
              </li>
            ))}
          </ul>
        </section>
      </div>

      <HealthStatusCard health={health} endpointPath={env.healthEndpointPath} />

      <section className="sk-card p-6">
        <h2 className="text-sm font-bold text-ink-primary">API configuration (public only)</h2>
        <dl className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-surface-canvas p-3">
            <dt className="text-[11px] font-medium text-ink-muted">VITE_API_BASE_URL</dt>
            <dd className="mt-0.5 break-all font-mono text-xs text-ink-primary">{env.apiBaseUrl}</dd>
          </div>
          <div className="rounded-xl bg-surface-canvas p-3">
            <dt className="text-[11px] font-medium text-ink-muted">Health Endpoint</dt>
            <dd className="mt-0.5 font-mono text-xs text-ink-primary">GET {env.healthEndpointPath}</dd>
          </div>
          <div className="rounded-xl bg-surface-canvas p-3">
            <dt className="text-[11px] font-medium text-ink-muted">Request Timeout</dt>
            <dd className="mt-0.5 font-mono text-xs text-ink-primary">{env.apiTimeoutMs} ms</dd>
          </div>
        </dl>

        {health.result ? (
          <div className="mt-4">
            <p className="text-xs font-medium text-ink-muted">Verified response payload</p>
            <pre className="mt-1.5 overflow-x-auto rounded-xl border border-surface-border bg-surface-canvas p-3 font-mono text-xs text-ink-primary">
              {JSON.stringify(health.result.payload, null, 2)}
            </pre>
          </div>
        ) : null}
      </section>
    </div>
  );
}

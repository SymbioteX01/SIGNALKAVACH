import { useState, type FormEvent } from 'react';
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
  { name: 'Detection rule engine', status: 'Active · v1.0.0', tone: 'emerald' as const },
  { name: 'Risk scoring engine', status: 'Active · v1.0.0', tone: 'emerald' as const },
  { name: 'QR decoding (OpenCV)', status: 'Active', tone: 'emerald' as const },
  { name: 'Screenshot OCR (Tesseract)', status: 'Optional · Graceful fallback', tone: 'amber' as const },
  { name: 'AI explanation (Claude)', status: 'Optional · Local fallback', tone: 'amber' as const },
  { name: 'Database persistence', status: 'SQLite + Alembic', tone: 'emerald' as const },
  { name: 'PDF reporting (ReportLab)', status: 'Active', tone: 'emerald' as const },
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
      notify('Preferences saved locally in your browser.', 'emerald');
    } catch {
      notify('Unable to save preferences in browser storage.', 'danger');
    }
  }

  return (
    <div className="space-y-8">
      <SectionHeader
        index="07"
        eyebrow="Settings & Health"
        title="Settings and system health"
        subtitle="Local display preferences and live readiness status across backend capabilities."
      />

      <HealthStatusCard health={health} endpointPath={env.healthEndpointPath} />

      <div className="grid grid-cols-1 gap-px border border-white/15 bg-white/15 lg:grid-cols-2">
        <form onSubmit={handleSave} className="space-y-5 bg-kavach-obsidian p-6">
          <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-kavach-text">
            Preferences (Local Browser)
          </h2>

          <div>
            <label htmlFor="pref-language" className="block text-xs text-kavach-muted">
              Language
            </label>
            <select
              id="pref-language"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="mt-1.5 w-full border border-white/20 bg-kavach-bg px-3 py-2.5 text-sm text-kavach-text focus:border-kavach-emerald focus:outline-none"
            >
              <option value="English">English</option>
              <option value="Hindi">Hindi (planned translations)</option>
              <option value="Marathi">Marathi (planned translations)</option>
            </select>
          </div>

          <div>
            <label htmlFor="pref-style" className="block text-xs text-kavach-muted">
              Explanation style
            </label>
            <select
              id="pref-style"
              value={style}
              onChange={(e) => setStyle(e.target.value)}
              className="mt-1.5 w-full border border-white/20 bg-kavach-bg px-3 py-2.5 text-sm text-kavach-text focus:border-kavach-emerald focus:outline-none"
            >
              <option value="Simple">Simple</option>
              <option value="Technical">Technical</option>
            </select>
          </div>

          <button type="submit" className="kavach-btn-primary">
            Save changes
          </button>
        </form>

        <section className="bg-kavach-obsidian p-6">
          <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-kavach-text">
            App Status
          </h2>
          <ul className="mt-4 divide-y divide-white/10">
            <li className="flex items-center justify-between py-3 text-sm">
              <span className="text-kavach-text">Server</span>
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
              <li key={mod.name} className="flex items-center justify-between gap-4 py-3 text-sm">
                <span className="text-kavach-muted">{mod.name}</span>
                <StatusBadge label={mod.status} tone={mod.tone} />
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="border border-white/15 bg-kavach-obsidian p-6">
        <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-kavach-text">
          Public Client API Configuration
        </h2>
        <dl className="mt-4 grid grid-cols-1 gap-px border border-white/15 bg-white/15 md:grid-cols-3">
          <div className="bg-kavach-bg p-4">
            <dt className="text-[10px] uppercase tracking-[0.14em] text-kavach-muted">
              VITE_API_BASE_URL
            </dt>
            <dd className="mt-1 font-mono text-xs text-kavach-text">{env.apiBaseUrl}</dd>
          </div>
          <div className="bg-kavach-bg p-4">
            <dt className="text-[10px] uppercase tracking-[0.14em] text-kavach-muted">
              Health Endpoint
            </dt>
            <dd className="mt-1 font-mono text-xs text-kavach-text">
              GET {env.healthEndpointPath}
            </dd>
          </div>
          <div className="bg-kavach-bg p-4">
            <dt className="text-[10px] uppercase tracking-[0.14em] text-kavach-muted">
              Request Timeout
            </dt>
            <dd className="mt-1 font-mono text-xs text-kavach-text">{env.apiTimeoutMs} ms</dd>
          </div>
        </dl>

        {health.result ? (
          <div className="mt-5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-kavach-muted">
              Verified Response Payload
            </p>
            <pre className="mt-2 overflow-x-auto border border-white/15 bg-kavach-bg p-4 font-mono text-xs text-kavach-emerald">
              {JSON.stringify(health.result.payload, null, 2)}
            </pre>
          </div>
        ) : null}
      </section>
    </div>
  );
}

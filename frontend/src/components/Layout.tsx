import { useState, type ReactNode } from 'react';
import {
  Activity,
  FileText,
  Home,
  Lock,
  Menu,
  ScanSearch,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import type { ConnectivityState } from '../types/health';

interface LayoutProps {
  children: ReactNode;
  connectivityState: ConnectivityState;
}

const ACTIVE_NAV_ITEMS = [
  { to: '/', label: 'Overview', icon: Home, end: true },
  { to: '/status', label: 'System Status', icon: Activity, end: false },
] as const;

const PLANNED_MODULES = [
  { label: 'Payment Check', icon: ScanSearch },
  { label: 'Before You Pay', icon: ShieldAlert },
  { label: 'Incident Reports', icon: FileText },
] as const;

function StatusDot({ state }: { state: ConnectivityState }) {
  const colorClass =
    state === 'connected'
      ? 'bg-kavach-emerald'
      : state === 'checking'
        ? 'bg-slate-400 animate-pulse'
        : 'bg-kavach-danger';

  return <span className={`h-2 w-2 rounded-full ${colorClass}`} aria-hidden="true" />;
}

export function Layout({ children, connectivityState }: LayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const headerStatusText =
    connectivityState === 'connected'
      ? 'API Connected'
      : connectivityState === 'checking'
        ? 'API Checking'
        : 'API Disconnected';

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="flex items-center justify-between px-2 py-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-kavach-emerald/30 bg-kavach-emerald/10">
              <ShieldCheck className="h-5 w-5 text-kavach-emerald" aria-hidden="true" />
            </div>
            <div>
              <span className="block text-sm font-bold tracking-wider text-slate-100">
                SIGNALKAVACH
              </span>
              <span className="block text-[11px] text-kavach-muted">
                Foundation · v0.1.0
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-md p-1.5 text-kavach-muted hover:bg-kavach-border hover:text-slate-100 lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav aria-label="Primary navigation" className="mt-6 space-y-1">
          <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Active Shell
          </p>
          {ACTIVE_NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'border border-kavach-emerald/25 bg-kavach-emerald/10 text-kavach-emerald'
                    : 'border border-transparent text-kavach-muted hover:bg-kavach-panel-elevated hover:text-slate-100'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="mt-7 border-t border-kavach-border pt-5">
          <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Upcoming Modules
          </p>
          <ul className="space-y-1" aria-label="Planned modules not yet implemented">
            {PLANNED_MODULES.map(({ label, icon: Icon }) => (
              <li
                key={label}
                aria-disabled="true"
                className="flex cursor-default items-center justify-between rounded-lg px-3 py-2 text-sm text-slate-500"
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0 opacity-60" aria-hidden="true" />
                  <span>{label}</span>
                </span>
                <span className="rounded border border-slate-700/80 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-slate-500">
                  Planned
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="rounded-xl border border-kavach-emerald/20 bg-kavach-emerald/5 p-3.5">
        <div className="flex items-start gap-2.5">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-kavach-emerald" aria-hidden="true" />
          <p className="text-xs leading-relaxed text-emerald-200/90">
            We never ask for your OTP, UPI PIN, or password.
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-kavach-bg text-slate-100 soc-grid-bg">
      {/* Mobile slide-over sidebar (mounted only when open to avoid duplicate nav landmarks) */}
      {mobileMenuOpen ? (
        <>
          <div
            className="fixed inset-0 z-30 bg-black/70 lg:hidden"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside
            aria-label="Mobile navigation"
            className="fixed inset-y-0 left-0 z-40 w-72 border-r border-kavach-border bg-kavach-panel lg:hidden"
          >
            {sidebarContent}
          </aside>
        </>
      ) : null}

      <div className="mx-auto flex min-h-screen max-w-7xl">
        {/* Desktop sidebar */}
        <aside className="hidden w-64 shrink-0 border-r border-kavach-border bg-kavach-panel/90 lg:block">
          <div className="sticky top-0 h-screen">{sidebarContent}</div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-kavach-border bg-kavach-bg/90 px-4 backdrop-blur sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="rounded-lg border border-kavach-border bg-kavach-panel p-2 text-slate-200 hover:border-kavach-emerald/40 lg:hidden"
                aria-label="Open navigation menu"
              >
                <Menu className="h-4 w-4" />
              </button>
              <span className="inline-flex items-center rounded-md border border-slate-700 bg-kavach-panel px-2.5 py-1 text-xs font-medium text-kavach-muted">
                Mission 01 · Active Development
              </span>
            </div>

            <div className="flex items-center gap-2 rounded-full border border-kavach-border bg-kavach-panel px-3 py-1.5 text-xs font-medium text-slate-200">
              <StatusDot state={connectivityState} />
              <span>{headerStatusText}</span>
            </div>
          </header>

          <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>

          <footer className="border-t border-kavach-border px-4 py-4 text-xs text-slate-500 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <span>SIGNALKAVACH — Stop the scam before the money moves.</span>
              <span>NIRMAAN 2027 · GHRCEM Pune · Foundation Build</span>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}

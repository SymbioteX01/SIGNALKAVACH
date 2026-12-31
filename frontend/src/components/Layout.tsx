import { useState, type FormEvent, type ReactNode } from 'react';
import {
  BarChart3,
  FileText,
  Home,
  Lock,
  Menu,
  Search,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';
import type { ConnectivityState } from '../types/health';
import { PulseBeacon } from './ui/PulseBeacon';

interface LayoutProps {
  children: ReactNode;
  connectivityState: ConnectivityState;
}

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/check', label: 'Check', icon: Search, end: false },
  { to: '/analysis', label: 'Result', icon: BarChart3, end: false },
  { to: '/protection', label: 'Before you pay', icon: Shield, end: false },
  { to: '/incidents', label: 'My reports', icon: FileText, end: false },
  { to: '/settings', label: 'Settings', icon: SlidersHorizontal, end: false },
] as const;

export function Layout({ children, connectivityState }: LayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  const beaconTone =
    connectivityState === 'connected'
      ? 'emerald'
      : connectivityState === 'checking'
        ? 'amber'
        : 'danger';

  const statusText =
    connectivityState === 'connected'
      ? 'Live API · Connected'
      : connectivityState === 'checking'
        ? 'Checking server...'
        : 'Server offline';

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = searchQuery.trim();
    navigate(trimmed ? `/incidents?q=${encodeURIComponent(trimmed)}` : '/incidents');
  }

  const sidebarInner = (
    <div className="flex h-full flex-col px-4 py-6">
      <NavLink
        to="/"
        onClick={() => setMobileMenuOpen(false)}
        className="flex items-center gap-2.5 px-2"
      >
        <ShieldCheck className="h-7 w-7 text-brand" strokeWidth={2.2} aria-hidden="true" />
        <span className="text-[19px] font-bold tracking-tight">
          <span className="text-ink-primary">Signal</span>
          <span className="text-brand">Kavach</span>
        </span>
      </NavLink>

      <nav aria-label="Primary navigation" className="mt-7 space-y-1">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setMobileMenuOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-brand-soft font-semibold text-brand'
                  : 'text-ink-body hover:bg-slate-100 hover:text-ink-primary'
              }`
            }
          >
            <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="mt-6 rounded-xl bg-tone-safe-bg px-3.5 py-3">
        <div className="flex items-start gap-2.5">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-tone-safe" aria-hidden="true" />
          <p className="text-xs font-medium leading-relaxed text-tone-safe">
            We never ask for your OTP, PIN or password.
          </p>
        </div>
      </div>

      <p className="mt-auto px-2 pt-6 text-[11px] text-ink-muted">
        NIRMAAN 2027 · GHRCEM Pune
      </p>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-surface-canvas text-ink-primary">
      {/* Desktop white sidebar matching PDF */}
      <aside className="hidden w-60 shrink-0 border-r border-surface-border bg-white lg:block">
        <div className="sticky top-0 h-screen">{sidebarInner}</div>
      </aside>

      {/* Mobile slide-over drawer (mounted only when open) */}
      {mobileMenuOpen ? (
        <>
          <div
            className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside
            aria-label="Mobile navigation"
            className="fixed inset-y-0 left-0 z-50 w-64 border-r border-surface-border bg-white shadow-xl lg:hidden"
          >
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              className="absolute right-3 top-5 rounded-lg p-1.5 text-ink-muted hover:bg-slate-100 hover:text-ink-primary"
            >
              <X className="h-4 w-4" />
            </button>
            {sidebarInner}
          </aside>
        </>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar: search field left + status pill right */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-surface-border/70 bg-surface-canvas/90 px-4 backdrop-blur sm:px-8">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-surface-border bg-white text-ink-primary hover:bg-slate-50 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>

            <form onSubmit={handleSearchSubmit} className="w-full max-w-md">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search checks and reports"
                  aria-label="Search checks and reports"
                  className="w-full rounded-xl border border-surface-border bg-white py-2 pl-9 pr-3 text-sm text-ink-primary placeholder:text-slate-400 focus:border-brand focus:outline-none"
                />
              </div>
            </form>
          </div>

          <NavLink
            to="/settings"
            className="hidden shrink-0 items-center gap-2 rounded-full border border-surface-border bg-white px-3.5 py-1.5 text-xs font-medium text-ink-body shadow-sm transition-colors hover:border-slate-300 sm:inline-flex"
          >
            <PulseBeacon tone={beaconTone} />
            <span>{statusText}</span>
          </NavLink>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-8 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}

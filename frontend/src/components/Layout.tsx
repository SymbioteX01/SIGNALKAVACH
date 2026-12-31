import { useState, type ReactNode } from 'react';
import { Lock, Menu, ShieldCheck, X } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import type { ConnectivityState } from '../types/health';
import { PulseBeacon } from './ui/PulseBeacon';

interface LayoutProps {
  children: ReactNode;
  connectivityState: ConnectivityState;
}

const NAV_ITEMS = [
  { to: '/', label: 'Home', end: true },
  { to: '/check', label: 'Check', end: false },
  { to: '/analysis', label: 'Result', end: false },
  { to: '/protection', label: 'Before you pay', end: false },
  { to: '/incidents', label: 'My reports', end: false },
  { to: '/settings', label: 'Settings', end: false },
] as const;

export function Layout({ children, connectivityState }: LayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const beaconTone =
    connectivityState === 'connected'
      ? 'emerald'
      : connectivityState === 'checking'
        ? 'amber'
        : 'danger';

  const statusText =
    connectivityState === 'connected'
      ? 'API Connected'
      : connectivityState === 'checking'
        ? 'API Checking'
        : 'API Disconnected';

  return (
    <div className="min-h-screen kavach-atmosphere text-kavach-text flex flex-col">
      {/* Top editorial minimal nav bar inspired by sharp monochrome layout + safety status */}
      <header className="sticky top-0 z-30 border-b border-white/15 kavach-nav-scrim backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
          <NavLink to="/" className="flex items-center gap-2.5 shrink-0">
            <span className="flex h-8 w-8 items-center justify-center border border-kavach-emerald/50 bg-kavach-obsidian">
              <ShieldCheck className="h-4 w-4 text-kavach-emerald" aria-hidden="true" />
            </span>
            <span className="font-display text-sm font-semibold tracking-[0.18em] text-kavach-text">
              SIGNALKAVACH
            </span>
          </NavLink>

          {/* Desktop centered minimal navigation with signature 6px active dot */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-7 lg:flex"
          >
            {NAV_ITEMS.map(({ to, label, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `relative py-2 text-xs font-medium tracking-[0.06em] transition-colors ${
                    isActive
                      ? 'text-kavach-text'
                      : 'text-kavach-muted hover:text-kavach-text'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span>{label}</span>
                    {isActive ? (
                      <span
                        className="absolute -bottom-1.5 left-1/2 -translate-x-1/2"
                        aria-hidden="true"
                      >
                        <PulseBeacon tone="white" ring />
                      </span>
                    ) : null}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <NavLink
              to="/settings"
              className="hidden items-center gap-2 border border-white/20 bg-kavach-obsidian px-3 py-1.5 text-[11px] font-medium tracking-[0.06em] text-kavach-text transition-colors hover:border-white/40 sm:inline-flex"
            >
              <PulseBeacon tone={beaconTone} ring={connectivityState === 'connected'} />
              <span>{statusText}</span>
            </NavLink>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-9 w-9 items-center justify-center border border-white/20 bg-kavach-obsidian text-kavach-text hover:border-kavach-emerald lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile slide-over drawer (mounted only when open to avoid duplicate landmarks) */}
      {mobileMenuOpen ? (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/80 lg:hidden"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside
            aria-label="Mobile navigation"
            className="fixed inset-y-0 right-0 z-50 flex w-72 flex-col justify-between border-l border-white/20 bg-kavach-obsidian p-6 lg:hidden"
          >
            <div>
              <div className="flex items-center justify-between border-b border-white/15 pb-4">
                <span className="font-display text-xs font-semibold tracking-[0.18em] text-kavach-text">
                  NAVIGATION
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="inline-flex h-8 w-8 items-center justify-center border border-white/20 text-kavach-text"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <nav aria-label="Mobile primary links" className="mt-6 flex flex-col divide-y divide-white/10">
                {NAV_ITEMS.map(({ to, label, end }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={end}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center justify-between py-3.5 text-sm font-medium ${
                        isActive ? 'text-kavach-emerald' : 'text-kavach-muted hover:text-kavach-text'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span>{label}</span>
                        {isActive ? <PulseBeacon tone="emerald" ring /> : null}
                      </>
                    )}
                  </NavLink>
                ))}
              </nav>
            </div>

            <div className="space-y-3 border-t border-white/15 pt-4">
              <div className="flex items-center gap-2 text-xs text-kavach-text">
                <PulseBeacon tone={beaconTone} ring={connectivityState === 'connected'} />
                <span>{statusText}</span>
              </div>
              <p className="flex items-start gap-2 text-[11px] leading-relaxed text-kavach-emerald">
                <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>We never ask for your OTP, UPI PIN, or password.</span>
              </p>
            </div>
          </aside>
        </>
      ) : null}

      {/* Main content container */}
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
        {children}
      </main>

      {/* Architectural footer with safety guarantee */}
      <footer className="border-t border-white/15 bg-kavach-obsidian">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-4 px-4 py-6 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-10">
          <div className="flex items-center gap-2.5 text-xs text-kavach-emerald">
            <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>We never ask for your OTP, UPI PIN, or password.</span>
          </div>

          <div className="flex flex-col gap-1 text-[11px] tracking-[0.06em] text-kavach-muted md:flex-row md:items-center md:gap-4">
            <span>SIGNALKAVACH — Stop the scam before the money moves.</span>
            <span className="hidden text-white/25 md:inline" aria-hidden="true">
              /
            </span>
            <span className="uppercase">NIRMAAN 2027 · GHRCEM Pune</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

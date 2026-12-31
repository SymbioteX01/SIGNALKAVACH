interface PulseBeaconProps {
  tone?: 'emerald' | 'amber' | 'danger' | 'white' | 'muted';
  ring?: boolean;
  className?: string;
}

const DOT_COLORS = {
  emerald: 'bg-kavach-emerald',
  amber: 'bg-kavach-amber',
  danger: 'bg-kavach-danger',
  white: 'bg-kavach-text',
  muted: 'bg-slate-500',
} as const;

const RING_COLORS = {
  emerald: 'border-kavach-emerald',
  amber: 'border-kavach-amber',
  danger: 'border-kavach-danger',
  white: 'border-kavach-text',
  muted: 'border-slate-500',
} as const;

/** Signature 6px dot + optional 1px expanding ring motif inspired by the editorial reference. */
export function PulseBeacon({
  tone = 'emerald',
  ring = false,
  className = '',
}: PulseBeaconProps) {
  return (
    <span className={`relative inline-flex h-1.5 w-1.5 shrink-0 ${className}`} aria-hidden="true">
      {ring ? (
        <span
          className={`kavach-pulse-ring absolute inset-0 rounded-full border ${RING_COLORS[tone]}`}
        />
      ) : null}
      <span className={`relative inline-flex h-1.5 w-1.5 rounded-full ${DOT_COLORS[tone]}`} />
    </span>
  );
}

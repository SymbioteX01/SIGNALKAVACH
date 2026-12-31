interface PulseBeaconProps {
  tone?: 'emerald' | 'amber' | 'danger' | 'indigo' | 'muted';
  className?: string;
}

const DOT_COLORS = {
  emerald: 'bg-tone-safe',
  amber: 'bg-amber-600',
  danger: 'bg-tone-danger',
  indigo: 'bg-brand',
  muted: 'bg-slate-400',
} as const;

export function PulseBeacon({ tone = 'emerald', className = '' }: PulseBeaconProps) {
  return (
    <span
      className={`inline-flex h-2 w-2 shrink-0 rounded-full ${DOT_COLORS[tone]} ${className}`}
      aria-hidden="true"
    />
  );
}

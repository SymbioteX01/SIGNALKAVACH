interface MetricCellProps {
  value: string | number;
  label: string;
  sublabel: string;
  tone?: 'default' | 'emerald' | 'amber' | 'danger';
  index?: string;
}

const VALUE_TONES = {
  default: 'text-kavach-text',
  emerald: 'text-kavach-emerald',
  amber: 'text-kavach-amber',
  danger: 'text-kavach-danger',
} as const;

/**
 * Architectural hairline KPI cell pairing oversized geometric numerals with
 * crisp bottom-left micro labels (zero rounded SaaS card clutter).
 */
export function MetricCell({
  value,
  label,
  sublabel,
  tone = 'default',
  index,
}: MetricCellProps) {
  return (
    <div className="group flex min-h-[152px] flex-col justify-between bg-kavach-obsidian/70 p-6 transition-colors hover:bg-kavach-panel-soft">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-kavach-muted">
          {index ?? 'METRIC'}
        </span>
        <span
          className={`h-1.5 w-1.5 rounded-full ${
            tone === 'danger'
              ? 'bg-kavach-danger'
              : tone === 'amber'
                ? 'bg-kavach-amber'
                : tone === 'emerald'
                  ? 'bg-kavach-emerald'
                  : 'bg-white/40'
          }`}
          aria-hidden="true"
        />
      </div>

      <p className={`my-2 font-display text-4xl font-bold tracking-tight tabular-nums sm:text-5xl ${VALUE_TONES[tone]}`}>
        {value}
      </p>

      <div>
        <p className="text-sm font-medium text-kavach-text">{label}</p>
        <p className="mt-0.5 text-xs text-kavach-muted">{sublabel}</p>
      </div>
    </div>
  );
}

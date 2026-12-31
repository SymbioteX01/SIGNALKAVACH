type BadgeTone = 'neutral' | 'emerald' | 'amber' | 'danger' | 'outline';

interface StatusBadgeProps {
  label: string;
  tone?: BadgeTone;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: 'border-white/20 bg-white/5 text-slate-200',
  emerald: 'border-kavach-emerald/45 bg-kavach-emerald/10 text-kavach-emerald',
  amber: 'border-kavach-amber/45 bg-kavach-amber/10 text-kavach-amber',
  danger: 'border-kavach-danger/45 bg-kavach-danger/10 text-kavach-danger',
  outline: 'border-white/20 bg-transparent text-kavach-muted',
};

export function StatusBadge({ label, tone = 'neutral' }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] whitespace-nowrap ${TONE_CLASSES[tone]}`}
    >
      {label}
    </span>
  );
}

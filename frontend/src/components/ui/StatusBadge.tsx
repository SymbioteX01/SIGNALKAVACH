type BadgeTone = 'neutral' | 'emerald' | 'amber' | 'danger' | 'indigo' | 'outline';

interface StatusBadgeProps {
  label: string;
  tone?: BadgeTone;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: 'bg-slate-100 text-slate-600 border-transparent',
  emerald: 'bg-[#E6F9EE] text-[#15803D] border-transparent',
  amber: 'bg-[#FEF3C7] text-[#92400E] border-transparent',
  danger: 'bg-[#FCE7EB] text-[#BE123C] border-transparent',
  indigo: 'bg-brand-soft text-brand border-transparent',
  outline: 'bg-slate-50 text-slate-600 border-surface-border',
};

export function StatusBadge({ label, tone = 'neutral' }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${TONE_CLASSES[tone]}`}
    >
      {label}
    </span>
  );
}

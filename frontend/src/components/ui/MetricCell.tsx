interface MetricCellProps {
  value: string | number;
  label: string;
  sublabel: string;
  tone?: 'indigo' | 'danger' | 'warn' | 'safe';
}

const CARD_STYLES = {
  indigo: {
    wrap: 'bg-[#F4F5FF] border-t-[#3B36C4]',
    num: 'text-[#332CB0]',
  },
  danger: {
    wrap: 'bg-[#FDF2F4] border-t-[#BE123C]',
    num: 'text-[#BE123C]',
  },
  warn: {
    wrap: 'bg-[#FEF9EB] border-t-[#92400E]',
    num: 'text-[#92400E]',
  },
  safe: {
    wrap: 'bg-[#ECFDF5] border-t-[#15803D]',
    num: 'text-[#15803D]',
  },
} as const;

export function MetricCell({ value, label, sublabel, tone = 'indigo' }: MetricCellProps) {
  const styles = CARD_STYLES[tone];
  return (
    <div
      className={`flex min-h-[136px] flex-col justify-between rounded-2xl border border-surface-border border-t-[3px] p-5 shadow-card ${styles.wrap}`}
    >
      <p className="text-xs font-semibold text-ink-primary">{label}</p>
      <p className={`my-2 text-4xl font-bold tracking-tight tabular-nums ${styles.num}`}>
        {value}
      </p>
      <p className="text-xs text-ink-muted">{sublabel}</p>
    </div>
  );
}

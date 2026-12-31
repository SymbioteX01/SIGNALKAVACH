import type { ReactNode } from 'react';

interface SectionHeaderProps {
  index: string;
  eyebrow: string;
  title: string;
  subtitle?: string;
  action?: ReactNode;
}

export function SectionHeader({
  index,
  eyebrow,
  title,
  subtitle,
  action,
}: SectionHeaderProps) {
  return (
    <div className="flex flex-col gap-4 border-b border-white/15 pb-6 md:flex-row md:items-end md:justify-between">
      <div>
        <div className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-kavach-muted">
          <span className="font-mono text-kavach-emerald">{index}</span>
          <span className="h-px w-8 bg-white/25" aria-hidden="true" />
          <span>{eyebrow}</span>
        </div>
        <h1 className="mt-3 font-display text-2xl font-medium tracking-tight text-kavach-text sm:text-3xl">
          {title}
        </h1>
        {subtitle ? (
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-kavach-muted">
            {subtitle}
          </p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

import type { ReactNode } from 'react';
import { Shield } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-surface-border bg-slate-50/70 px-6 py-8 text-center">
      <Shield className="h-6 w-6 text-ink-muted" aria-hidden="true" />
      <h3 className="mt-2.5 text-sm font-semibold text-ink-primary">{title}</h3>
      <p className="mt-1 max-w-md text-xs text-ink-muted">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

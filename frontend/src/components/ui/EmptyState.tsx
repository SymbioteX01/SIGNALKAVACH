import type { ReactNode } from 'react';
import { Shield } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center border border-white/15 bg-kavach-obsidian/70 px-6 py-12 text-center">
      <Shield className="h-6 w-6 text-kavach-muted" aria-hidden="true" />
      <h3 className="mt-3 text-sm font-medium text-kavach-text">{title}</h3>
      <p className="mt-1 max-w-md text-xs leading-relaxed text-kavach-muted">
        {description}
      </p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

import { ArrowLeft, Compass } from 'lucide-react';
import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <section className="mx-auto max-w-lg rounded-xl border border-kavach-border bg-kavach-panel p-8 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-kavach-border bg-kavach-bg">
        <Compass className="h-6 w-6 text-kavach-muted" aria-hidden="true" />
      </div>
      <h1 className="mt-4 text-xl font-bold text-slate-100">Page not found</h1>
      <p className="mt-2 text-sm text-kavach-muted">
        Only the Mission 01 Overview and System Status shell views are available right now.
      </p>
      <Link
        to="/"
        className="mt-5 inline-flex items-center gap-2 rounded-lg border border-kavach-emerald/40 bg-kavach-emerald/10 px-4 py-2 text-sm font-medium text-kavach-emerald transition-colors hover:bg-kavach-emerald/20"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to Overview</span>
      </Link>
    </section>
  );
}

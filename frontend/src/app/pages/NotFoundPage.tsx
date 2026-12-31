import { ArrowLeft, Compass } from 'lucide-react';
import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <section className="sk-card mx-auto max-w-md p-10 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft text-brand">
        <Compass className="h-6 w-6" aria-hidden="true" />
      </div>
      <h1 className="mt-4 text-xl font-bold text-ink-primary">Page not found</h1>
      <p className="mt-1.5 text-sm text-ink-muted">
        That page is not part of SignalKavach.
      </p>
      <Link to="/" className="sk-btn-primary mt-6">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to Home</span>
      </Link>
    </section>
  );
}

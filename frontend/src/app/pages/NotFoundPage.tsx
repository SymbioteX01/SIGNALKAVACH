import { ArrowLeft, Compass } from 'lucide-react';
import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <section className="mx-auto max-w-lg border border-white/15 bg-kavach-obsidian p-10 text-center">
      <Compass className="mx-auto h-7 w-7 text-kavach-muted" aria-hidden="true" />
      <p className="mt-4 font-mono text-xs uppercase tracking-[0.2em] text-kavach-emerald">
        404
      </p>
      <h1 className="mt-2 font-display text-2xl font-medium text-kavach-text">
        Page not found
      </h1>
      <p className="mt-2 text-xs leading-relaxed text-kavach-muted">
        That route is not part of the SIGNALKAVACH workspace.
      </p>
      <Link to="/" className="kavach-btn-primary mt-6">
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Back to Home</span>
      </Link>
    </section>
  );
}

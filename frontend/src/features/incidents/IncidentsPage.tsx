import { useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FileText, Search } from 'lucide-react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { EmptyState } from '../../components/ui/EmptyState';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useToast } from '../../components/ui/ToastProvider';
import { createIncident, fetchIncidents } from '../../services/kavachApi';
import type { IncidentStatus, RiskLevel } from '../../types/models';

const createIncidentSchema = z.object({
  title: z.string().trim().min(4, 'Title must be at least 4 characters.').max(160),
  category: z.string().trim().min(2, 'Category is required.').max(80),
  summary: z.string().trim().min(10, 'Provide a brief description (10+ characters).').max(2000),
});

const STATUS_OPTIONS: Array<'ALL' | IncidentStatus> = [
  'ALL',
  'OPEN',
  'UNDER_REVIEW',
  'ACTION_REQUIRED',
  'RESOLVED',
  'CLOSED',
];

interface LocationPrefill {
  prefillIncident?: {
    title: string;
    severity: RiskLevel;
    summary: string;
    related_scan_id: string | null;
  };
}

function statusBadgeTone(status: IncidentStatus) {
  switch (status) {
    case 'ACTION_REQUIRED':
      return 'danger';
    case 'OPEN':
    case 'UNDER_REVIEW':
      return 'amber';
    case 'RESOLVED':
    case 'CLOSED':
      return 'emerald';
  }
}

export function IncidentsPage() {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const prefill = (location.state as LocationPrefill | null)?.prefillIncident;

  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [statusFilter, setStatusFilter] = useState<'ALL' | IncidentStatus>('ALL');
  const [showForm, setShowForm] = useState(Boolean(prefill));
  const [title, setTitle] = useState(prefill?.title ?? '');
  const [category, setCategory] = useState('Suspicious Payment Request');
  const [severity, setSeverity] = useState<RiskLevel>(prefill?.severity ?? 'HIGH');
  const [amountLabel, setAmountLabel] = useState('');
  const [summary, setSummary] = useState(prefill?.summary ?? '');
  const [relatedScanId] = useState<string | null>(prefill?.related_scan_id ?? null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const incidentsQuery = useQuery({
    queryKey: ['incidents', statusFilter, query],
    queryFn: () => fetchIncidents({ status: statusFilter, q: query }),
    retry: false,
    refetchOnWindowFocus: false,
  });

  const incidents = incidentsQuery.data ?? [];

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    const parsed = createIncidentSchema.safeParse({ title, category, summary });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? 'Invalid report details.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await createIncident({
        title: parsed.data.title,
        category: parsed.data.category,
        severity,
        summary: parsed.data.summary,
        amount_label: amountLabel.trim() || undefined,
        related_scan_id: relatedScanId,
      });
      void queryClient.invalidateQueries({ queryKey: ['incidents'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard', 'summary'] });
      notify(`${created.reference} saved.`, 'emerald');
      navigate(`/incidents/${created.id}`);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Unable to save report.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        icon={<FileText className="h-4 w-4" aria-hidden="true" />}
        title="My reports"
        subtitle="Your reports, stored in this app. Nothing is filed with the police automatically."
      />

      <div>
        <button
          type="button"
          onClick={() => setShowForm((prev) => !prev)}
          className="sk-btn-primary"
        >
          {showForm ? 'Close form' : 'Report a fraud'}
        </button>
      </div>

      {showForm ? (
        <form onSubmit={(e) => void handleCreate(e)} className="sk-card space-y-4 p-6" noValidate>
          <h2 className="text-base font-bold text-ink-primary">New fraud report</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="inc-title" className="block text-xs font-medium text-ink-body">
                Title
              </label>
              <input
                id="inc-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Fake electricity bill SMS"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-ink-primary focus:border-brand focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="inc-category" className="block text-xs font-medium text-ink-body">
                Category
              </label>
              <input
                id="inc-category"
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-ink-primary focus:border-brand focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="inc-severity" className="block text-xs font-medium text-ink-body">
                Severity
              </label>
              <select
                id="inc-severity"
                value={severity}
                onChange={(e) => setSeverity(e.target.value as RiskLevel)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-ink-primary focus:border-brand focus:outline-none"
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="CRITICAL">Critical</option>
              </select>
            </div>
            <div>
              <label htmlFor="inc-amount" className="block text-xs font-medium text-ink-body">
                Amount involved (optional)
              </label>
              <input
                id="inc-amount"
                type="text"
                value={amountLabel}
                onChange={(e) => setAmountLabel(e.target.value)}
                placeholder="e.g. ₹1,840"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-ink-primary focus:border-brand focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="inc-summary" className="block text-xs font-medium text-ink-body">
              Description (never enter OTP, UPI PIN or password)
            </label>
            <textarea
              id="inc-summary"
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-ink-primary focus:border-brand focus:outline-none"
            />
          </div>

          {formError ? (
            <p role="alert" className="text-xs font-medium text-tone-danger">
              {formError}
            </p>
          ) : null}

          <div className="flex justify-end gap-2.5">
            <button type="button" onClick={() => setShowForm(false)} className="sk-btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="sk-btn-primary">
              {submitting ? 'Saving...' : 'Save report'}
            </button>
          </div>
        </form>
      ) : null}

      <div className="sk-card p-6">
        <div className="flex flex-col gap-3 border-b border-surface-divider pb-4 md:flex-row md:items-center md:justify-between">
          <h2 className="text-base font-bold text-ink-primary">All reports</h2>
          <div className="relative w-full max-w-xs">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter reports"
              aria-label="Filter reports"
              className="w-full rounded-lg border border-surface-border bg-surface-canvas py-1.5 pl-8 pr-3 text-xs text-ink-primary focus:border-brand focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5 pb-2">
          {STATUS_OPTIONS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                statusFilter === st
                  ? 'bg-brand text-white'
                  : 'bg-slate-100 text-ink-body hover:bg-slate-200'
              }`}
            >
              {st === 'ALL' ? 'All' : st.replace('_', ' ')}
            </button>
          ))}
        </div>

        {incidentsQuery.isError ? (
          <div className="mt-4">
            <EmptyState
              title="Server offline"
              description="Start the FastAPI backend to view and create reports."
            />
          </div>
        ) : incidentsQuery.isPending ? (
          <p className="py-6 text-center text-sm text-ink-muted">Loading reports...</p>
        ) : incidents.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title="No reports yet"
              description="Click Report a fraud above to create a new case record."
            />
          </div>
        ) : (
          <ul className="mt-2 divide-y divide-surface-divider">
            {incidents.map((item) => (
              <li key={item.id}>
                <Link
                  to={`/incidents/${item.id}`}
                  className="flex flex-col gap-2 py-4 transition-colors hover:bg-slate-50/70 sm:flex-row sm:items-center sm:justify-between sm:px-2 sm:rounded-lg"
                >
                  <p className="text-sm font-medium text-ink-primary">
                    {item.reference} · {item.title} ·{' '}
                    <span className="font-normal text-ink-muted">
                      {new Date(item.created_at).toLocaleDateString()}
                    </span>
                  </p>
                  <StatusBadge
                    label={item.status.replace('_', ' ')}
                    tone={statusBadgeTone(item.status)}
                  />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

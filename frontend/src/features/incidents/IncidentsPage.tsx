import { useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Search } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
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

function badgeToneForStatus(status: IncidentStatus) {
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
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const prefill = (location.state as LocationPrefill | null)?.prefillIncident;

  const [query, setQuery] = useState('');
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
      setFormError(parsed.error.issues[0]?.message ?? 'Invalid incident details.');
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
      notify(`${created.reference} saved to SQLite database.`, 'emerald');
      navigate(`/incidents/${created.id}`);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Unable to save incident.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-8">
      <SectionHeader
        index="05"
        eyebrow="Incident Management"
        title="My reports"
        subtitle="Stored locally in SIGNALKAVACH under the local demo profile. Nothing is filed with the police automatically."
        action={
          <button
            type="button"
            onClick={() => setShowForm((prev) => !prev)}
            className="kavach-btn-primary"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{showForm ? 'Close form' : 'Report a fraud'}</span>
          </button>
        }
      />

      {showForm ? (
        <form
          onSubmit={(e) => void handleCreate(e)}
          className="space-y-4 border border-kavach-emerald/40 bg-kavach-obsidian p-6"
          noValidate
        >
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-kavach-emerald">
              New Fraud Report
            </h2>
            <StatusBadge label="Not filed automatically" tone="outline" />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="inc-title" className="block text-xs text-kavach-muted">
                Title
              </label>
              <input
                id="inc-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Fake electricity bill SMS"
                className="mt-1.5 w-full border border-white/20 bg-kavach-bg px-3 py-2 text-sm text-kavach-text focus:border-kavach-emerald focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="inc-category" className="block text-xs text-kavach-muted">
                Category
              </label>
              <input
                id="inc-category"
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1.5 w-full border border-white/20 bg-kavach-bg px-3 py-2 text-sm text-kavach-text focus:border-kavach-emerald focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="inc-severity" className="block text-xs text-kavach-muted">
                Severity
              </label>
              <select
                id="inc-severity"
                value={severity}
                onChange={(e) => setSeverity(e.target.value as RiskLevel)}
                className="mt-1.5 w-full border border-white/20 bg-kavach-bg px-3 py-2 text-sm text-kavach-text focus:border-kavach-emerald focus:outline-none"
              >
                <option value="LOW">LOW</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="HIGH">HIGH</option>
                <option value="CRITICAL">CRITICAL</option>
              </select>
            </div>
            <div>
              <label htmlFor="inc-amount" className="block text-xs text-kavach-muted">
                Amount involved (optional)
              </label>
              <input
                id="inc-amount"
                type="text"
                value={amountLabel}
                onChange={(e) => setAmountLabel(e.target.value)}
                placeholder="e.g. ₹1,840"
                className="mt-1.5 w-full border border-white/20 bg-kavach-bg px-3 py-2 text-sm text-kavach-text focus:border-kavach-emerald focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="inc-summary" className="block text-xs text-kavach-muted">
              Description (never include OTP, UPI PIN, or password)
            </label>
            <textarea
              id="inc-summary"
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Summarize what happened and any suspicious link or handle."
              className="mt-1.5 w-full border border-white/20 bg-kavach-bg px-3 py-2 text-sm text-kavach-text focus:border-kavach-emerald focus:outline-none"
            />
          </div>

          {formError ? (
            <p role="alert" className="text-xs text-red-300">
              {formError}
            </p>
          ) : null}

          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setShowForm(false)} className="kavach-btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="kavach-btn-primary">
              {submitting ? 'Saving...' : 'Save incident report'}
            </button>
          </div>
        </form>
      ) : null}

      {/* Search & filter */}
      <div className="flex flex-col gap-3 border border-white/15 bg-kavach-obsidian p-4 md:flex-row md:items-center md:justify-between">
        <div className="relative max-w-md flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-kavach-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by reference, title, or category"
            aria-label="Search incidents"
            className="w-full border border-white/20 bg-kavach-bg py-2 pl-9 pr-3 text-xs text-kavach-text placeholder:text-slate-500 focus:border-kavach-emerald focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {STATUS_OPTIONS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`border px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors ${
                statusFilter === st
                  ? 'border-kavach-text bg-kavach-text text-kavach-obsidian'
                  : 'border-white/20 bg-transparent text-kavach-muted hover:text-kavach-text'
              }`}
            >
              {st.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {incidentsQuery.isError ? (
        <EmptyState
          title="Unable to load incidents"
          description="Confirm FastAPI is running and reachable."
        />
      ) : incidentsQuery.isPending ? (
        <div className="border border-white/15 bg-kavach-obsidian p-8 text-center text-xs text-kavach-muted">
          Loading incidents...
        </div>
      ) : incidents.length === 0 ? (
        <EmptyState
          title="No incident reports found"
          description="Create a fraud report above or adjust your search/status filter."
        />
      ) : (
        <div className="divide-y divide-white/15 border border-white/15 bg-kavach-obsidian">
          {incidents.map((item) => (
            <Link
              key={item.id}
              to={`/incidents/${item.id}`}
              className="flex flex-col gap-3 p-5 transition-colors hover:bg-kavach-panel-soft sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs text-kavach-emerald">{item.reference}</span>
                  <span className="text-sm font-medium text-kavach-text">{item.title}</span>
                </div>
                <p className="mt-1 text-xs text-kavach-muted">
                  {item.category}
                  {item.amount_label ? ` · ${item.amount_label}` : ''}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <StatusBadge
                  label={item.severity}
                  tone={item.severity === 'CRITICAL' || item.severity === 'HIGH' ? 'danger' : 'outline'}
                />
                <StatusBadge
                  label={item.status.replace('_', ' ')}
                  tone={badgeToneForStatus(item.status)}
                />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

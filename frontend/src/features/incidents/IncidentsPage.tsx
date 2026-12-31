import { useMemo, useState, type FormEvent } from 'react';
import { Plus, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import { EmptyState } from '../../components/ui/EmptyState';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useToast } from '../../components/ui/ToastProvider';
import { DEMO_INCIDENTS } from '../../lib/demoData';
import type { IncidentRecordPreview, IncidentStatus } from '../../types/models';

const createIncidentSchema = z.object({
  title: z.string().trim().min(4, 'Title must be at least 4 characters.').max(120),
  category: z.string().trim().min(2, 'Category is required.').max(60),
  summary: z.string().trim().min(10, 'Provide a brief description (10+ characters).').max(1000),
});

const STATUS_OPTIONS: Array<'ALL' | IncidentStatus> = [
  'ALL',
  'OPEN',
  'UNDER_REVIEW',
  'ACTION_REQUIRED',
  'RESOLVED',
  'CLOSED',
];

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
  const [incidents, setIncidents] = useState<IncidentRecordPreview[]>(DEMO_INCIDENTS);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | IncidentStatus>('ALL');
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Utility Impersonation');
  const [summary, setSummary] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const { notify } = useToast();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return incidents.filter((item) => {
      if (statusFilter !== 'ALL' && item.status !== statusFilter) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        item.reference.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [incidents, query, statusFilter]);

  function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    const parsed = createIncidentSchema.safeParse({ title, category, summary });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? 'Invalid incident details.');
      return;
    }

    const nextNum = String(incidents.length).padStart(3, '0');
    const created: IncidentRecordPreview = {
      id: `local-inc-${nextNum}`,
      reference: `INC-${nextNum}`,
      title: parsed.data.title,
      category: parsed.data.category,
      severity: 'HIGH',
      status: 'OPEN',
      summary: parsed.data.summary,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      timeline: [
        {
          id: `evt-${Date.now()}`,
          label: 'Local preview report created (database persistence in M08)',
          timestamp: new Date().toLocaleString(),
          severity: 'normal',
        },
      ],
      evidence: [],
      isDemo: true,
    };

    setIncidents((prev) => [created, ...prev]);
    setTitle('');
    setSummary('');
    setShowForm(false);
    notify(`${created.reference} added to local preview list (not persisted yet).`, 'amber');
  }

  return (
    <div className="space-y-8">
      <SectionHeader
        index="05"
        eyebrow="Incident Management"
        title="My reports"
        subtitle="Reports stored locally in preview mode until Mission 08 database persistence. Nothing is filed with the police automatically."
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
          onSubmit={handleCreate}
          className="space-y-4 border border-kavach-emerald/40 bg-kavach-obsidian p-6"
          noValidate
        >
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-kavach-emerald">
              New Fraud Report (Local Preview)
            </h2>
            <StatusBadge label="Not sent to police" tone="outline" />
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
                placeholder="e.g. Fake KYC suspension SMS"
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
            <button type="submit" className="kavach-btn-primary">
              Save preview report
            </button>
          </div>
        </form>
      ) : null}

      {/* Search & filter bar */}
      <div className="flex flex-col gap-3 border border-white/15 bg-kavach-obsidian p-4 md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1 max-w-md">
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

      {/* Incident register */}
      {filtered.length === 0 ? (
        <EmptyState
          title="No matching reports"
          description="Try clearing the search query or status filter."
        />
      ) : (
        <div className="divide-y divide-white/15 border border-white/15 bg-kavach-obsidian">
          {filtered.map((item) => (
            <Link
              key={item.id}
              to={`/incidents/${item.id}`}
              className="flex flex-col gap-3 p-5 transition-colors hover:bg-kavach-panel-soft sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs text-kavach-emerald">{item.reference}</span>
                  <span className="text-sm font-medium text-kavach-text">{item.title}</span>
                  {item.isDemo ? <StatusBadge label="Sample" tone="outline" /> : null}
                </div>
                <p className="mt-1 text-xs text-kavach-muted">
                  {item.category}
                  {item.amountLabel ? ` · ${item.amountLabel}` : ''}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <StatusBadge label={item.severity} tone={item.severity === 'CRITICAL' || item.severity === 'HIGH' ? 'danger' : 'outline'} />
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

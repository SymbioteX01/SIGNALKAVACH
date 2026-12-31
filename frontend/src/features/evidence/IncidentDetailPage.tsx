import { useState, type ChangeEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FileText } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { EmptyState } from '../../components/ui/EmptyState';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useToast } from '../../components/ui/ToastProvider';
import {
  fetchIncidentById,
  getIncidentReportUrl,
  updateIncidentStatus,
  uploadIncidentEvidence,
} from '../../services/kavachApi';
import type { IncidentStatus } from '../../types/models';

const RESPONSE_STEPS = [
  'Call your bank.',
  'Call the cybercrime helpline 1930.',
  'Report at cybercrime.gov.in.',
  'Keep the transaction reference.',
] as const;

const STATUS_CHOICES: IncidentStatus[] = [
  'OPEN',
  'UNDER_REVIEW',
  'ACTION_REQUIRED',
  'RESOLVED',
  'CLOSED',
];

export function IncidentDetailPage() {
  const { id = '' } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const [note, setNote] = useState('');
  const [uploading, setUploading] = useState(false);

  const incidentQuery = useQuery({
    queryKey: ['incident', id],
    queryFn: () => fetchIncidentById(id),
    enabled: Boolean(id),
    retry: false,
    refetchOnWindowFocus: false,
  });

  const incident = incidentQuery.data;

  async function handleStatusChange(nextStatus: IncidentStatus) {
    if (!incident) return;
    try {
      await updateIncidentStatus(incident.id, nextStatus, note.trim() || undefined);
      setNote('');
      void queryClient.invalidateQueries({ queryKey: ['incident', incident.id] });
      void queryClient.invalidateQueries({ queryKey: ['incidents'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard', 'summary'] });
      notify(`Status updated to ${nextStatus.replace('_', ' ')}.`, 'emerald');
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Status update failed.', 'danger');
    }
  }

  async function handleFileUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file || !incident) return;
    setUploading(true);
    try {
      const saved = await uploadIncidentEvidence(incident.id, file);
      void queryClient.invalidateQueries({ queryKey: ['incident', incident.id] });
      notify(`Saved ${saved.original_filename} safely.`, 'emerald');
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Evidence upload failed.', 'danger');
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  }

  if (incidentQuery.isPending) {
    return (
      <div className="sk-card p-10 text-center text-sm text-ink-muted">
        Loading report...
      </div>
    );
  }

  if (!incident || incidentQuery.isError) {
    return (
      <EmptyState
        title="Report not found"
        description="The requested report could not be loaded from the backend."
        action={
          <Link to="/incidents" className="sk-btn-secondary">
            Back to My reports
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        icon={<FileText className="h-4 w-4" aria-hidden="true" />}
        title={`${incident.reference}: ${incident.title}`}
        subtitle={incident.summary}
        action={
          <StatusBadge
            label={incident.status.replace('_', ' ')}
            tone={
              incident.status === 'ACTION_REQUIRED'
                ? 'danger'
                : incident.status === 'CLOSED' || incident.status === 'RESOLVED'
                  ? 'emerald'
                  : 'amber'
            }
          />
        }
      />

      {/* Timeline + Do this now matching PDF Page 6 */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <section className="sk-card p-6 lg:col-span-2">
          <h2 className="text-base font-bold text-ink-primary">Timeline</h2>
          <ol className="mt-3 divide-y divide-surface-divider">
            {incident.events.map((evt) => (
              <li
                key={evt.id}
                className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <span className="text-sm text-ink-primary">{evt.description}</span>
                <StatusBadge
                  label={new Date(evt.created_at).toLocaleString()}
                  tone={evt.severity === 'warning' ? 'danger' : 'neutral'}
                />
              </li>
            ))}
          </ol>

          <div className="mt-5 border-t border-surface-divider pt-4">
            <label htmlFor="status-note" className="block text-xs font-medium text-ink-muted">
              Update status or add a note
            </label>
            <input
              id="status-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Optional note, e.g. Called bank"
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-ink-primary focus:border-brand focus:outline-none"
            />
            <div className="mt-3 flex flex-wrap gap-2">
              {STATUS_CHOICES.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => void handleStatusChange(st)}
                  disabled={incident.status === st && !note.trim()}
                  className="sk-btn-secondary py-1.5 text-xs"
                >
                  {st.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>
        </section>

        <aside className="sk-card h-fit p-6">
          <h2 className="text-base font-bold text-ink-primary">Do this now</h2>
          <ol className="mt-3 space-y-2 text-sm text-ink-body">
            {RESPONSE_STEPS.map((step, idx) => (
              <li key={step}>
                {idx + 1}. {step}
              </li>
            ))}
          </ol>
          <p className="mt-4 text-xs text-ink-muted">
            Nothing is filed with your bank or the police automatically.
          </p>
        </aside>
      </div>

      {/* Your proof card matching PDF Page 6 */}
      <section className="sk-card p-6">
        <h2 className="text-base font-bold text-ink-primary">Your proof</h2>

        {incident.evidence_files.length === 0 ? (
          <p className="mt-3 text-sm text-ink-muted">
            No proof files added yet. Supported: PNG, JPG, WebP, PDF or TXT (max 5 MB).
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-surface-divider">
            {incident.evidence_files.map((file) => (
              <li
                key={file.id}
                className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink-primary">
                    {file.original_filename}
                  </p>
                  <p className="mt-0.5 break-all font-mono text-[11px] text-ink-muted">
                    SHA-256: {file.sha256_hash}
                  </p>
                </div>
                <StatusBadge label="Saved safely" tone="emerald" />
              </li>
            ))}
          </ul>
        )}

        <div className="mt-5 flex flex-wrap gap-3">
          <a
            href={getIncidentReportUrl(incident.id)}
            target="_blank"
            rel="noreferrer"
            className="sk-btn-primary"
          >
            Download report
          </a>
          <label className="sk-btn-secondary cursor-pointer">
            <span>{uploading ? 'Uploading...' : 'Add proof'}</span>
            <input
              type="file"
              accept=".png,.jpg,.jpeg,.webp,.pdf,.txt"
              onChange={(e) => void handleFileUpload(e)}
              disabled={uploading}
              className="sr-only"
            />
          </label>
        </div>
        <p className="mt-3 text-[11px] text-ink-muted">
          SHA-256 digests check file integrity relative to upload time; they do not prove sender authenticity.
        </p>
      </section>
    </div>
  );
}

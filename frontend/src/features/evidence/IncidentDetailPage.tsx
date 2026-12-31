import { useState, type ChangeEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Download, FileCheck2, Upload } from 'lucide-react';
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
  'Call your bank or card issuer immediately to report the suspicious transfer.',
  'Call the Indian national cybercrime helpline: 1930.',
  'File an official report at https://cybercrime.gov.in.',
  'Keep the transaction reference ID, SMS text, and payment screenshots.',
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
      notify(`Status updated to ${nextStatus}.`, 'emerald');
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
      notify(`Uploaded ${saved.original_filename} (SHA-256 recorded).`, 'emerald');
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Evidence upload failed.', 'danger');
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  }

  if (incidentQuery.isPending) {
    return (
      <div className="border border-white/15 bg-kavach-obsidian p-10 text-center text-xs text-kavach-muted">
        Loading incident record...
      </div>
    );
  }

  if (!incident || incidentQuery.isError) {
    return (
      <EmptyState
        title="Incident not found"
        description="The requested incident record could not be loaded from the backend."
        action={
          <Link to="/incidents" className="kavach-btn-secondary">
            Back to reports
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/incidents"
          className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.12em] text-kavach-muted hover:text-kavach-text"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to My reports</span>
        </Link>
        <div className="flex items-center gap-2">
          <StatusBadge label={incident.severity} tone={incident.severity === 'CRITICAL' || incident.severity === 'HIGH' ? 'danger' : 'outline'} />
          <StatusBadge label={incident.status.replace('_', ' ')} tone="amber" />
        </div>
      </div>

      <SectionHeader
        index="06"
        eyebrow="Incident Details & Evidence"
        title={`${incident.reference}: ${incident.title}`}
        subtitle={incident.summary}
      />

      <div className="grid grid-cols-1 gap-px border border-white/15 bg-white/15 lg:grid-cols-3">
        <section className="bg-kavach-obsidian p-6 lg:col-span-2">
          <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-kavach-text">
            Timeline
          </h2>
          <ol className="mt-4 divide-y divide-white/10">
            {incident.events.map((evt) => (
              <li key={evt.id} className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-sm text-kavach-text">{evt.description}</span>
                <StatusBadge
                  label={new Date(evt.created_at).toLocaleString()}
                  tone={evt.severity === 'warning' ? 'amber' : 'outline'}
                />
              </li>
            ))}
          </ol>

          <div className="mt-6 border-t border-white/15 pt-5">
            <label htmlFor="status-note" className="block text-xs text-kavach-muted">
              Optional update note
            </label>
            <input
              id="status-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Called bank fraud desk"
              className="mt-1.5 w-full border border-white/20 bg-kavach-bg px-3 py-2 text-xs text-kavach-text focus:border-kavach-emerald focus:outline-none"
            />
            <div className="mt-3 flex flex-wrap gap-2">
              {STATUS_CHOICES.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => void handleStatusChange(st)}
                  disabled={incident.status === st && !note.trim()}
                  className="kavach-btn-secondary py-1.5 text-[10px]"
                >
                  Mark {st.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>
        </section>

        <aside className="bg-kavach-obsidian p-6">
          <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-kavach-text">
            Do This Now
          </h2>
          <ol className="mt-4 space-y-3 text-xs leading-relaxed text-kavach-muted">
            {RESPONSE_STEPS.map((step, idx) => (
              <li key={step} className="flex gap-3">
                <span className="font-mono text-kavach-emerald">0{idx + 1}</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
          <p className="mt-5 border-t border-white/15 pt-4 text-[11px] text-kavach-muted">
            SIGNALKAVACH does not automatically contact banks or submit complaints to law enforcement.
          </p>
        </aside>
      </div>

      <section className="border border-white/15 bg-kavach-obsidian p-6">
        <div className="flex flex-col gap-4 border-b border-white/15 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-kavach-text">
              Evidence Inventory
            </h2>
            <p className="mt-1 text-xs text-kavach-muted">
              SHA-256 digests confirm file integrity relative to upload time, not sender authenticity.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <label className="kavach-btn-secondary cursor-pointer">
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{uploading ? 'Uploading...' : 'Add evidence'}</span>
              <input
                type="file"
                accept=".png,.jpg,.jpeg,.webp,.pdf,.txt"
                onChange={(e) => void handleFileUpload(e)}
                disabled={uploading}
                className="sr-only"
              />
            </label>
            <a
              href={getIncidentReportUrl(incident.id)}
              target="_blank"
              rel="noreferrer"
              className="kavach-btn-primary"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Download PDF report</span>
            </a>
          </div>
        </div>

        {incident.evidence_files.length === 0 ? (
          <p className="mt-5 text-xs text-kavach-muted">
            No evidence files uploaded yet. Supported: PNG, JPG, WebP, PDF, TXT (max 5 MB).
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-white/10">
            {incident.evidence_files.map((file) => (
              <li
                key={file.id}
                className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3">
                  <FileCheck2 className="mt-0.5 h-4 w-4 shrink-0 text-kavach-emerald" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="truncate font-mono text-sm text-kavach-text">
                      {file.original_filename}
                    </p>
                    <p className="mt-0.5 break-all font-mono text-[11px] text-kavach-muted">
                      SHA-256: {file.sha256_hash}
                    </p>
                  </div>
                </div>
                <StatusBadge label={`${file.size_bytes} bytes`} tone="emerald" />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

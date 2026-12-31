import { ArrowLeft, Download, FileCheck2 } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { EmptyState } from '../../components/ui/EmptyState';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useToast } from '../../components/ui/ToastProvider';
import { DEMO_INCIDENTS } from '../../lib/demoData';

const RESPONSE_STEPS = [
  'Call your bank or card issuer immediately to report the suspicious transfer.',
  'Call the Indian national cybercrime helpline: 1930.',
  'File an official report at https://cybercrime.gov.in.',
  'Keep the transaction reference ID, SMS text, and payment screenshots.',
] as const;

export function IncidentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { notify } = useToast();
  const incident = DEMO_INCIDENTS.find((item) => item.id === id) ?? DEMO_INCIDENTS[0];

  if (!incident) {
    return (
      <EmptyState
        title="Incident not found"
        description="The requested incident record does not exist in preview data."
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
      <div className="flex items-center justify-between">
        <Link
          to="/incidents"
          className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.12em] text-kavach-muted hover:text-kavach-text"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to My reports</span>
        </Link>
        <StatusBadge label="Sample report · Evidence API in M09" tone="amber" />
      </div>

      <SectionHeader
        index="06"
        eyebrow="Incident Details & Evidence"
        title={`${incident.reference}: ${incident.title}`}
        subtitle={incident.summary}
      />

      <div className="grid grid-cols-1 gap-px border border-white/15 bg-white/15 lg:grid-cols-3">
        {/* Timeline */}
        <section className="bg-kavach-obsidian p-6 lg:col-span-2">
          <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-kavach-text">
            Timeline
          </h2>
          <ol className="mt-4 divide-y divide-white/10">
            {incident.timeline.map((evt) => (
              <li key={evt.id} className="flex items-center justify-between gap-4 py-4">
                <span className="text-sm text-kavach-text">{evt.label}</span>
                <StatusBadge
                  label={evt.timestamp}
                  tone={
                    evt.severity === 'critical'
                      ? 'danger'
                      : evt.severity === 'warning'
                        ? 'amber'
                        : 'outline'
                  }
                />
              </li>
            ))}
          </ol>
        </section>

        {/* Official Cyber Response Checklist */}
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

      {/* Evidence inventory */}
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
          <button
            type="button"
            onClick={() =>
              notify('ReportLab PDF export connects to the backend in Mission 09.', 'amber')
            }
            className="kavach-btn-primary"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Download PDF (M09)</span>
          </button>
        </div>

        {incident.evidence.length === 0 ? (
          <p className="mt-5 text-xs text-kavach-muted">
            No evidence files attached in this sample report.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-white/10">
            {incident.evidence.map((file) => (
              <li
                key={file.id}
                className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3">
                  <FileCheck2 className="mt-0.5 h-4 w-4 text-kavach-emerald" aria-hidden="true" />
                  <div>
                    <p className="font-mono text-sm text-kavach-text">{file.filename}</p>
                    <p className="mt-0.5 font-mono text-[11px] text-kavach-muted">
                      SHA-256: {file.sha256}
                    </p>
                  </div>
                </div>
                <StatusBadge label="Preview record" tone="emerald" />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

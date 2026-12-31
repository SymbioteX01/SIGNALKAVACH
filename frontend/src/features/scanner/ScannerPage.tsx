import { useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  Link2,
  Loader2,
  Lock,
  MessageSquareWarning,
  QrCode,
  Upload,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useToast } from '../../components/ui/ToastProvider';
import {
  analyzeQrImage,
  analyzeScreenshot,
  analyzeText,
  analyzeUrl,
} from '../../services/kavachApi';
import type { ScanInputType } from '../../types/models';

const textInputSchema = z
  .string()
  .trim()
  .min(3, 'Enter at least 3 characters to analyze.')
  .max(4000, 'Input exceeds the 4,000-character limit.');

const urlInputSchema = z
  .string()
  .trim()
  .url('Enter a full URL starting with http:// or https://.')
  .max(2048, 'URL exceeds the 2,048-character limit.');

const TABS: Array<{ id: ScanInputType; label: string; icon: typeof MessageSquareWarning }> = [
  { id: 'text', label: 'Message', icon: MessageSquareWarning },
  { id: 'url', label: 'Link', icon: Link2 },
  { id: 'qr', label: 'QR code', icon: QrCode },
  { id: 'image', label: 'Screenshot', icon: Upload },
];

const INDICATORS_LIST = [
  { label: 'Words that rush or threaten you', kind: 'Message' },
  { label: 'Requests for OTP, UPI PIN or password', kind: 'Message' },
  { label: 'Deceptive or IP-based web addresses', kind: 'Link' },
  { label: 'Unverified QR payee destinations', kind: 'QR' },
] as const;

export function ScannerPage() {
  const [activeTab, setActiveTab] = useState<ScanInputType>('text');
  const [textValue, setTextValue] = useState('');
  const [urlValue, setUrlValue] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { notify } = useToast();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMsg(null);

    try {
      let result;
      if (activeTab === 'text') {
        const parsed = textInputSchema.safeParse(textValue);
        if (!parsed.success) {
          setErrorMsg(parsed.error.issues[0]?.message ?? 'Invalid message input.');
          return;
        }
        setSubmitting(true);
        result = await analyzeText(parsed.data);
      } else if (activeTab === 'url') {
        const parsed = urlInputSchema.safeParse(urlValue);
        if (!parsed.success) {
          setErrorMsg(parsed.error.issues[0]?.message ?? 'Invalid URL input.');
          return;
        }
        setSubmitting(true);
        result = await analyzeUrl(parsed.data);
      } else {
        if (!selectedFile) {
          setErrorMsg(`Select a ${activeTab === 'qr' ? 'QR code' : 'screenshot'} image file first.`);
          return;
        }
        setSubmitting(true);
        result =
          activeTab === 'qr'
            ? await analyzeQrImage(selectedFile)
            : await analyzeScreenshot(selectedFile);
      }

      void queryClient.invalidateQueries({ queryKey: ['dashboard', 'summary'] });
      void queryClient.invalidateQueries({ queryKey: ['scans'] });
      notify(
        `Analysis complete: ${result.assessment.risk_level} (${result.assessment.risk_score}/100).`,
        result.assessment.risk_level === 'LOW' ? 'emerald' : 'amber',
      );
      navigate(result.id ? `/analysis/${result.id}` : '/analysis', {
        state: { scanResult: result },
      });
    } catch (error) {
      setErrorMsg(
        error instanceof Error ? error.message : 'Unable to analyze input right now.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-8">
      <SectionHeader
        index="02"
        eyebrow="Threat Scanner"
        title="Check before you pay"
        subtitle="Never enter an OTP, UPI PIN, or password here. Submitted content is evaluated by deterministic rules without opening links."
        action={<StatusBadge label="Live backend scanner" tone="emerald" />}
      />

      <div className="flex items-start gap-3 border border-kavach-emerald/40 bg-kavach-emerald/5 p-4">
        <Lock className="mt-0.5 h-4 w-4 shrink-0 text-kavach-emerald" aria-hidden="true" />
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-kavach-emerald">
            Safe checking guarantee
          </p>
          <p className="mt-1 text-xs text-kavach-muted">
            Links are inspected purely as text (SSRF-safe). Uploaded images are checked by file signature and decoded locally.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-px border border-white/15 bg-white/15 lg:grid-cols-3">
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="space-y-6 bg-kavach-obsidian p-6 lg:col-span-2"
          noValidate
        >
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-kavach-muted">
              What did you receive?
            </p>
            <div className="mt-3 grid grid-cols-2 gap-px border border-white/15 bg-white/15 sm:grid-cols-4">
              {TABS.map(({ id, label, icon: Icon }) => {
                const selected = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => {
                      setActiveTab(id);
                      setErrorMsg(null);
                    }}
                    className={`flex items-center justify-center gap-2 px-3 py-3 text-xs font-semibold uppercase tracking-[0.1em] transition-colors ${
                      selected
                        ? 'bg-kavach-text text-kavach-obsidian'
                        : 'bg-kavach-obsidian text-kavach-muted hover:bg-kavach-panel hover:text-kavach-text'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {activeTab === 'text' ? (
            <div>
              <label htmlFor="scanner-message" className="block text-xs font-medium text-kavach-text">
                Paste the suspicious SMS, email, or chat message
              </label>
              <textarea
                id="scanner-message"
                rows={6}
                value={textValue}
                onChange={(e) => setTextValue(e.target.value)}
                placeholder="Example: Your electricity will be disconnected tonight. Pay now via http://power-bill.example/pay and share the OTP."
                className="mt-2 w-full border border-white/20 bg-kavach-bg px-3.5 py-3 font-mono text-xs leading-relaxed text-kavach-text placeholder:text-slate-500 focus:border-kavach-emerald focus:outline-none"
              />
            </div>
          ) : null}

          {activeTab === 'url' ? (
            <div>
              <label htmlFor="scanner-url" className="block text-xs font-medium text-kavach-text">
                Paste the link (it will never be opened)
              </label>
              <input
                id="scanner-url"
                type="url"
                value={urlValue}
                onChange={(e) => setUrlValue(e.target.value)}
                placeholder="http://power-bill.example/pay"
                className="mt-2 w-full border border-white/20 bg-kavach-bg px-3.5 py-3 font-mono text-xs text-kavach-text placeholder:text-slate-500 focus:border-kavach-emerald focus:outline-none"
              />
            </div>
          ) : null}

          {activeTab === 'qr' || activeTab === 'image' ? (
            <div>
              <label htmlFor="scanner-file" className="block text-xs font-medium text-kavach-text">
                Upload {activeTab === 'qr' ? 'QR code image' : 'screenshot image'} (PNG, JPEG, or WebP, max 5 MB)
              </label>
              <div className="mt-2 border border-dashed border-white/25 bg-kavach-bg p-8 text-center">
                <Upload className="mx-auto h-6 w-6 text-kavach-muted" aria-hidden="true" />
                <input
                  id="scanner-file"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => {
                    const file = e.target.files?.[0] ?? null;
                    setSelectedFile(file);
                    setErrorMsg(null);
                  }}
                  className="mt-4 block w-full text-xs text-kavach-muted file:mr-4 file:border file:border-white/25 file:bg-kavach-panel file:px-4 file:py-2 file:text-xs file:font-semibold file:uppercase file:tracking-[0.1em] file:text-kavach-text hover:file:border-kavach-emerald"
                />
                {selectedFile ? (
                  <p className="mt-3 font-mono text-xs text-kavach-emerald">
                    Selected: {selectedFile.name} ({selectedFile.size} bytes)
                  </p>
                ) : null}
              </div>
              {activeTab === 'image' ? (
                <p className="mt-2 text-[11px] text-kavach-muted">
                  Screenshot OCR runs only when Tesseract is installed on the host machine; otherwise metadata is validated safely with an honest status notice.
                </p>
              ) : null}
            </div>
          ) : null}

          {errorMsg ? (
            <p role="alert" className="border border-kavach-danger/50 bg-kavach-danger/10 px-3 py-2 text-xs text-red-300">
              {errorMsg}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-5">
            <span className="text-[11px] text-kavach-muted">
              Results are saved to the local SQLite database for incident linkage.
            </span>
            <button type="submit" disabled={submitting} className="kavach-btn-primary">
              {submitting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : null}
              <span>{submitting ? 'Analyzing...' : 'Run security check'}</span>
              {!submitting ? <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /> : null}
            </button>
          </div>
        </form>

        <aside className="bg-kavach-obsidian p-6">
          <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-kavach-text">
            What We Look For
          </h2>
          <ul className="mt-4 divide-y divide-white/10">
            {INDICATORS_LIST.map((item) => (
              <li key={item.label} className="flex items-center justify-between gap-3 py-4">
                <span className="text-xs leading-relaxed text-kavach-muted">{item.label}</span>
                <StatusBadge label={item.kind} tone="outline" />
              </li>
            ))}
          </ul>
          <div className="mt-6 border-t border-white/15 pt-4">
            <p className="text-[11px] leading-relaxed text-kavach-muted">
              SIGNALKAVACH cannot verify a sender’s true identity or recover funds. Official
              verification with your bank or provider is always recommended.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

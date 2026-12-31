import { useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Loader2, Lock, Search, Upload } from 'lucide-react';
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
  .min(3, 'Enter at least 3 characters to check.')
  .max(4000, 'Input exceeds the 4,000-character limit.');

const urlInputSchema = z
  .string()
  .trim()
  .url('Enter a full link starting with http:// or https://.')
  .max(2048, 'URL exceeds the 2,048-character limit.');

const TABS: Array<{ id: ScanInputType; label: string; cta: string }> = [
  { id: 'text', label: 'Message', cta: 'Check this message' },
  { id: 'url', label: 'Link', cta: 'Check this link' },
  { id: 'qr', label: 'QR code', cta: 'Check this QR code' },
  { id: 'image', label: 'Screenshot', cta: 'Check this screenshot' },
];

const LOOK_FOR = [
  { label: 'Words that rush or scare you', tag: 'Message' },
  { label: 'Asking for your OTP or PIN', tag: 'Message' },
  { label: 'Fake website addresses', tag: 'Link' },
  { label: 'Where a QR code really goes', tag: 'QR' },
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

  const currentTab = TABS.find((t) => t.id === activeTab) ?? TABS[0]!;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMsg(null);

    try {
      let result;
      if (activeTab === 'text') {
        const parsed = textInputSchema.safeParse(textValue);
        if (!parsed.success) {
          setErrorMsg(parsed.error.issues[0]?.message ?? 'Invalid message.');
          return;
        }
        setSubmitting(true);
        result = await analyzeText(parsed.data);
      } else if (activeTab === 'url') {
        const parsed = urlInputSchema.safeParse(urlValue);
        if (!parsed.success) {
          setErrorMsg(parsed.error.issues[0]?.message ?? 'Invalid link.');
          return;
        }
        setSubmitting(true);
        result = await analyzeUrl(parsed.data);
      } else {
        if (!selectedFile) {
          setErrorMsg(`Please select a ${activeTab === 'qr' ? 'QR code' : 'screenshot'} image.`);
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
        `Check complete: ${result.assessment.risk_level} (${result.assessment.risk_score}/100).`,
        result.assessment.risk_level === 'LOW' ? 'emerald' : 'amber',
      );
      navigate(result.id ? `/analysis/${result.id}` : '/analysis', {
        state: { scanResult: result },
      });
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Unable to check right now.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        icon={<Search className="h-4 w-4" aria-hidden="true" />}
        title="Check before you pay"
        subtitle="Never enter an OTP, UPI PIN or password here."
      />

      {/* Safe checking banner matching PDF Page 2 */}
      <section className="sk-banner flex items-center gap-4 p-5 sm:p-6">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-brand">
          <Lock className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <h2 className="text-base font-bold text-white">Safe checking</h2>
          <p className="text-sm text-indigo-100">
            Links are read as text and never opened.
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <form onSubmit={(e) => void handleSubmit(e)} className="sk-card space-y-5 p-6 lg:col-span-2" noValidate>
          <div>
            <h2 className="text-base font-bold text-ink-primary">What did you receive?</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {TABS.map(({ id, label }) => {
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
                    className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                      selected
                        ? 'bg-brand text-white shadow-sm'
                        : 'border border-surface-border bg-white text-ink-body hover:bg-slate-50'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {activeTab === 'text' ? (
            <div>
              <label htmlFor="scanner-message" className="block text-sm font-medium text-ink-body">
                Paste the message here
              </label>
              <textarea
                id="scanner-message"
                rows={6}
                value={textValue}
                onChange={(e) => setTextValue(e.target.value)}
                placeholder="Your electricity will be disconnected tonight. Pay now: http://power-bill.example/pay and share the OTP."
                className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm leading-relaxed text-ink-primary placeholder:text-slate-400 focus:border-brand focus:outline-none"
              />
            </div>
          ) : null}

          {activeTab === 'url' ? (
            <div>
              <label htmlFor="scanner-url" className="block text-sm font-medium text-ink-body">
                Paste the link here
              </label>
              <input
                id="scanner-url"
                type="url"
                value={urlValue}
                onChange={(e) => setUrlValue(e.target.value)}
                placeholder="http://power-bill.example/pay"
                className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-ink-primary placeholder:text-slate-400 focus:border-brand focus:outline-none"
              />
            </div>
          ) : null}

          {activeTab === 'qr' || activeTab === 'image' ? (
            <div>
              <label htmlFor="scanner-file" className="block text-sm font-medium text-ink-body">
                Upload a {activeTab === 'qr' ? 'QR code image' : 'screenshot'} (PNG, JPG or WebP, max 5 MB)
              </label>
              <div className="mt-2 rounded-xl border-2 border-dashed border-slate-300 bg-surface-canvas p-8 text-center">
                <Upload className="mx-auto h-6 w-6 text-brand" aria-hidden="true" />
                <input
                  id="scanner-file"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => {
                    setSelectedFile(e.target.files?.[0] ?? null);
                    setErrorMsg(null);
                  }}
                  className="mt-4 block w-full text-xs text-ink-muted file:mr-4 file:rounded-lg file:border-0 file:bg-brand-soft file:px-4 file:py-2 file:text-xs file:font-semibold file:text-brand hover:file:bg-indigo-100"
                />
                {selectedFile ? (
                  <p className="mt-3 text-xs font-medium text-tone-safe">
                    Selected: {selectedFile.name}
                  </p>
                ) : null}
              </div>
              {activeTab === 'image' ? (
                <p className="mt-2 text-xs text-ink-muted">
                  Screenshot OCR runs when Tesseract is installed on the backend host; otherwise image metadata is checked safely.
                </p>
              ) : null}
            </div>
          ) : null}

          {errorMsg ? (
            <p role="alert" className="rounded-xl border border-rose-200 bg-tone-danger-bg px-3.5 py-2.5 text-xs font-medium text-tone-danger">
              {errorMsg}
            </p>
          ) : null}

          <button type="submit" disabled={submitting} className="sk-btn-primary w-full py-3">
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
            <span>{submitting ? 'Checking...' : currentTab.cta}</span>
          </button>
        </form>

        <aside className="sk-card h-fit p-6">
          <h2 className="text-base font-bold text-ink-primary">What we look for</h2>
          <ul className="mt-4 divide-y divide-surface-divider">
            {LOOK_FOR.map((item) => (
              <li key={item.label} className="flex items-center justify-between gap-3 py-3.5">
                <span className="text-sm text-ink-body">{item.label}</span>
                <StatusBadge label={item.tag} tone="neutral" />
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  );
}

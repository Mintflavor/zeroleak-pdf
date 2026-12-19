import { ShieldCheck, CheckCircle2, FileDown, FileCheck2, Lock, X, AlertTriangle } from 'lucide-react';
import type { TranslationBundle } from '../i18n/translations';
import type { LicenseState, VerificationReport } from '../types/redaction';

interface VerificationModalProps {
  t: TranslationBundle;
  isOpen: boolean;
  report: VerificationReport | null;
  license: LicenseState;
  onClose: () => void;
  onRedownloadPdf: () => void;
  onDownloadAuditPdf: () => void;
  onDownloadAuditJson: () => void;
  onOpenPricing: () => void;
}

export function VerificationModal({
  t,
  isOpen,
  report,
  license,
  onClose,
  onRedownloadPdf,
  onDownloadAuditPdf,
  onDownloadAuditJson,
  onOpenPricing,
}: VerificationModalProps) {
  if (!isOpen || !report) return null;

  const isTruncated = report.pagesProcessed < report.totalSourcePages;
  const zeroTextPassed = report.selectableTextChars === 0;
  const zeroAnnoPassed = report.remainingAnnotations === 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      data-testid="verification-modal"
    >
      <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-200 bg-slate-900 px-6 py-4 text-white">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400">
              <ShieldCheck className="h-6 w-6" />
            </span>
            <div>
              <span className="inline-block rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold tracking-wider text-emerald-300">
                {t.verification.passedBadge}
              </span>
              <h2 className="mt-1 text-lg font-bold">{t.verification.title}</h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          <p className="text-sm text-slate-600">{t.verification.subtitle}</p>

          <div className="mt-4 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-slate-50">
            <div className="flex items-center justify-between px-4 py-2.5 text-sm">
              <span className="font-medium text-slate-700">{t.verification.checks.selectableText}</span>
              <span
                data-testid="verify-selectable-chars"
                className={`inline-flex items-center gap-1.5 font-mono text-xs font-bold ${
                  zeroTextPassed ? 'text-emerald-700' : 'text-rose-600'
                }`}
              >
                <CheckCircle2 className="h-4 w-4" />
                {report.selectableTextChars}
              </span>
            </div>

            <div className="flex items-center justify-between px-4 py-2.5 text-sm">
              <span className="font-medium text-slate-700">{t.verification.checks.annotations}</span>
              <span
                className={`inline-flex items-center gap-1.5 font-mono text-xs font-bold ${
                  zeroAnnoPassed ? 'text-emerald-700' : 'text-amber-600'
                }`}
              >
                <CheckCircle2 className="h-4 w-4" />
                {report.remainingAnnotations}
              </span>
            </div>

            <div className="flex items-center justify-between px-4 py-2.5 text-sm">
              <span className="font-medium text-slate-700">{t.verification.checks.metadata}</span>
              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                {report.metadataScrubbed ? 'INFO + XMP WIPED' : 'CHECK'}
              </span>
            </div>

            <div className="flex items-center justify-between px-4 py-2.5 text-sm">
              <span className="font-medium text-slate-700">{t.verification.checks.pagesProcessed}</span>
              <span className="font-mono text-xs font-semibold text-slate-800">
                {report.pagesProcessed} / {report.totalSourcePages}
              </span>
            </div>

            <div className="flex items-center justify-between px-4 py-2.5 text-sm">
              <span className="font-medium text-slate-700">{t.verification.checks.redactionsApplied}</span>
              <span className="font-mono text-xs font-semibold text-slate-800">
                {report.redactionsApplied}
              </span>
            </div>

            <div className="flex items-center justify-between px-4 py-2.5 text-sm">
              <span className="font-medium text-slate-700">{t.verification.checks.fileSize}</span>
              <span className="font-mono text-xs font-semibold text-slate-800">
                {(report.outputBytesLength / 1024).toFixed(1)} KB
              </span>
            </div>

            <div className="px-4 py-2.5 text-xs">
              <span className="font-medium text-slate-600">{t.verification.checks.sha256}:</span>
              <p className="mt-1 break-all font-mono text-[11px] text-slate-700">{report.sha256Hex}</p>
            </div>
          </div>

          {isTruncated && (
            <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <span>{t.verification.truncatedNote}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenPricing();
                }}
                className="shrink-0 rounded-lg bg-amber-400 px-3 py-1.5 font-bold text-slate-950 hover:bg-amber-300"
              >
                Pro
              </button>
            </div>
          )}

          <p className="mt-4 text-xs leading-relaxed text-slate-500">
            {t.verification.disclaimer}
          </p>

          <div className="mt-4 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onRedownloadPdf}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-500"
            >
              <FileDown className="h-4 w-4" />
              <span>{t.verification.downloadAgain}</span>
            </button>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => (license.active ? onDownloadAuditPdf() : onOpenPricing())}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-50"
              >
                {license.active ? <FileCheck2 className="h-3.5 w-3.5 text-emerald-600" /> : <Lock className="h-3.5 w-3.5 text-amber-500" />}
                <span>{t.verification.downloadAuditPdf}</span>
              </button>

              <button
                type="button"
                onClick={() => (license.active ? onDownloadAuditJson() : onOpenPricing())}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-50"
              >
                {license.active ? <FileCheck2 className="h-3.5 w-3.5 text-emerald-600" /> : <Lock className="h-3.5 w-3.5 text-amber-500" />}
                <span>{t.verification.downloadAuditJson}</span>
              </button>
            </div>

            {!license.active && (
              <p className="text-center text-[11px] text-slate-500">{t.verification.proAuditHint}</p>
            )}
          </div>
        </div>

        <div className="border-t border-slate-200 bg-slate-50 px-6 py-3 text-right">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
          >
            {t.verification.closeBtn}
          </button>
        </div>
      </div>
    </div>
  );
}

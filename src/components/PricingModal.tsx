import { useState } from 'react';
import { Crown, Check, KeyRound, X, ExternalLink, Info } from 'lucide-react';
import {
  MONETIZATION_CONFIG,
  getActiveCheckoutUrl,
  isBillingAvailable,
} from '../config/monetization';
import type { TranslationBundle } from '../i18n/translations';
import {
  activateLicenseKey,
  deactivateLicense,
  deactivatePolarActivation,
} from '../lib/license';
import { appPath } from '../lib/routes';
import type { LicenseState } from '../types/redaction';

interface PricingModalProps {
  t: TranslationBundle;
  isOpen: boolean;
  license: LicenseState;
  onClose: () => void;
  onLicenseChange: (state: LicenseState) => void;
}

export function PricingModal({
  t,
  isOpen,
  license,
  onClose,
  onLicenseChange,
}: PricingModalProps) {
  const [keyInput, setKeyInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [showNotConfiguredTip, setShowNotConfiguredTip] = useState(false);

  if (!isOpen) return null;

  const billingPaused = MONETIZATION_CONFIG.billingPaused;
  const lifetimeUrl = getActiveCheckoutUrl('lifetime');
  const monthlyUrl = getActiveCheckoutUrl('monthly');
  const checkoutReady = isBillingAvailable();

  const handleCheckoutClick = (url: string | null) => {
    if (billingPaused) return;
    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer');
    } else {
      setShowNotConfiguredTip(true);
    }
  };

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (billingPaused || !keyInput.trim() || busy) return;
    setBusy(true);
    setStatusError(null);
    try {
      const res = await activateLicenseKey(keyInput);
      if (res.ok && res.state) {
        onLicenseChange(res.state);
        setKeyInput('');
      } else {
        setStatusError(res.error || t.pricing.invalidLicenseError);
      }
    } catch {
      setStatusError(t.pricing.invalidLicenseError);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      data-testid="pricing-modal"
    >
      <div className="my-8 w-full max-w-3xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950 px-6 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <Crown className="h-5 w-5 text-amber-400" />
            <div>
              <h2 className="text-lg font-bold">{t.pricing.title}</h2>
              <p className="text-xs text-slate-400">{t.pricing.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            data-testid="close-pricing-btn"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          {billingPaused && (
            <div
              data-testid="beta-coming-soon-banner"
              className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-emerald-950"
            >
              <span className="inline-block rounded-full bg-emerald-700 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-white">
                {t.pricing.comingSoonBadge}
              </span>
              <p className="mt-2 leading-relaxed">{t.pricing.comingSoonBanner}</p>
              <a
                href={MONETIZATION_CONFIG.githubIssuesUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1 font-semibold text-emerald-800 underline hover:text-emerald-950"
              >
                <span>{t.pricing.comingSoonFeedback}</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          )}

          {/* Two Plan Cards */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="relative rounded-2xl border-2 border-amber-400 bg-amber-50/40 p-5">
              <span className="absolute -top-2.5 right-4 rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-extrabold tracking-wider text-slate-950">
                {billingPaused ? t.pricing.comingSoonCta : t.pricing.bestValue}
              </span>
              <h3 className="text-base font-bold text-slate-900">{t.pricing.lifetimeTitle}</h3>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-slate-950">
                  ${MONETIZATION_CONFIG.prices.lifetimeUsd}
                </span>
                <span className="text-xs font-medium text-slate-500">
                  ({MONETIZATION_CONFIG.prices.lifetimeKrw})
                </span>
              </div>
              <p className="mt-2 text-xs text-slate-600">{t.pricing.lifetimeDesc}</p>
              <button
                type="button"
                disabled={billingPaused}
                aria-disabled={billingPaused}
                onClick={() => handleCheckoutClick(lifetimeUrl)}
                className={`mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                  billingPaused
                    ? 'cursor-not-allowed bg-slate-200 text-slate-600'
                    : 'bg-slate-950 text-white hover:bg-slate-800'
                }`}
              >
                <span>{billingPaused ? t.pricing.comingSoonCta : t.pricing.lifetimeCta}</span>
                {checkoutReady && !billingPaused && <ExternalLink className="h-3.5 w-3.5" />}
              </button>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
              <h3 className="text-base font-bold text-slate-900">{t.pricing.monthlyTitle}</h3>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-slate-950">
                  ${MONETIZATION_CONFIG.prices.monthlyUsd}
                </span>
                <span className="text-xs font-medium text-slate-500">
                  / mo ({MONETIZATION_CONFIG.prices.monthlyKrw})
                </span>
              </div>
              <p className="mt-2 text-xs text-slate-600">{t.pricing.monthlyDesc}</p>
              <button
                type="button"
                disabled={billingPaused}
                aria-disabled={billingPaused}
                onClick={() => handleCheckoutClick(monthlyUrl)}
                className={`mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border px-4 py-2.5 text-xs font-bold transition ${
                  billingPaused
                    ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-500'
                    : 'border-slate-300 bg-white text-slate-900 hover:bg-slate-100'
                }`}
              >
                <span>{billingPaused ? t.pricing.comingSoonCta : t.pricing.monthlyCta}</span>
                {checkoutReady && !billingPaused && <ExternalLink className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>

          <p className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-[11px] leading-relaxed text-slate-600">
            {billingPaused ? t.pricing.betaLegalNotice : t.pricing.legalNotice}{' '}
            <a href={appPath('terms.html')} className="font-semibold text-emerald-700 underline">
              {t.seo.footerLinks.terms}
            </a>{' '}
            ·{' '}
            <a href={appPath('privacy.html')} className="font-semibold text-emerald-700 underline">
              {t.seo.footerLinks.privacy}
            </a>
          </p>

          {!billingPaused && showNotConfiguredTip && !checkoutReady && (
            <div className="mt-3 flex items-start gap-2 rounded-xl border border-sky-200 bg-sky-50 p-3 text-xs text-sky-900">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
              <span>{t.pricing.checkoutNotConfigured}</span>
            </div>
          )}

          {/* Comparison Table */}
          <div className="mt-5 overflow-hidden rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 text-slate-700">
                <tr>
                  <th className="px-3.5 py-2.5 font-semibold">Feature</th>
                  <th className="px-3.5 py-2.5 font-semibold">{t.pricing.freeCol}</th>
                  <th className="px-3.5 py-2.5 font-bold text-emerald-700">{t.pricing.proCol}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {t.pricing.features.map((row) => (
                  <tr key={row.label}>
                    <td className="px-3.5 py-2 font-medium text-slate-800">{row.label}</td>
                    <td className="px-3.5 py-2 text-slate-500">{row.free}</td>
                    <td className="px-3.5 py-2 font-semibold text-emerald-700">{row.pro}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* License Key Activation */}
          <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
              <KeyRound className="h-4 w-4 text-emerald-600" />
              <span>{t.pricing.activateTitle}</span>
            </div>

            {license.active ? (
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
                <div className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-emerald-600" />
                  <span>
                    {t.pricing.activatedMessage} ({license.licenseKeyMasked})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    void deactivatePolarActivation(license);
                    onLicenseChange(deactivateLicense());
                  }}
                  className="rounded-md border border-emerald-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {t.pricing.deactivateBtn}
                </button>
              </div>
            ) : billingPaused ? (
              <p className="mt-2 text-xs text-slate-600">{t.pricing.comingSoonLicenseNote}</p>
            ) : (
              <form onSubmit={handleActivate} className="mt-2.5 flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={keyInput}
                  onChange={(e) => setKeyInput(e.target.value)}
                  placeholder={t.pricing.activatePlaceholder}
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={busy || !keyInput.trim()}
                  className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-500 disabled:opacity-50"
                >
                  {busy ? t.pricing.activating : t.pricing.activateBtn}
                </button>
              </form>
            )}

            {statusError && (
              <p className="mt-2 text-xs font-medium text-rose-600">{statusError}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

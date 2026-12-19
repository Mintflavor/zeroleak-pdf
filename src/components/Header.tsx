import { useEffect, useState } from 'react';
import { ShieldCheck, Globe, Crown, Download, FileSearch } from 'lucide-react';
import { MONETIZATION_CONFIG } from '../config/monetization';
import type { TranslationBundle } from '../i18n/translations';
import { appPath } from '../lib/routes';
import type { LicenseState, Locale } from '../types/redaction';

interface HeaderProps {
  t: TranslationBundle;
  locale: Locale;
  onToggleLocale: () => void;
  license: LicenseState;
  onOpenPricing: () => void;
  hasDocument: boolean;
  onQuickExport?: () => void;
  isExporting?: boolean;
  onOpenMetadataTab?: () => void;
}

export function Header({
  t,
  locale,
  onToggleLocale,
  license,
  onOpenPricing,
  hasDocument,
  onQuickExport,
  isExporting,
  onOpenMetadataTab,
}: HeaderProps) {
  const [externalBytes, setExternalBytes] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof performance === 'undefined') return;

    const calculateExternal = () => {
      try {
        const origin = window.location.origin;
        const entries = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
        let total = 0;
        for (const entry of entries) {
          if (!entry.name.startsWith(origin) && !entry.name.startsWith('blob:') && !entry.name.startsWith('data:')) {
            total += entry.transferSize || 0;
          }
        }
        setExternalBytes(total);
      } catch {
        // Ignore browser restriction
      }
    };

    calculateExternal();
    let observer: PerformanceObserver | null = null;
    if (typeof PerformanceObserver !== 'undefined') {
      try {
        observer = new PerformanceObserver(() => {
          calculateExternal();
        });
        observer.observe({ entryTypes: ['resource'] });
      } catch {
        // Ignore unsupported entryTypes
      }
    }

    return () => {
      observer?.disconnect();
    };
  }, []);

  const badgeText =
    externalBytes === 0
      ? t.nav.zeroUploadBadge
      : `${t.nav.bytesUploaded.split(':')[0]}: ${externalBytes} B`;

  const pricingLabel = license.active
    ? t.nav.proActiveBadge
    : MONETIZATION_CONFIG.billingPaused
      ? t.nav.pricingComingSoon
      : t.nav.pricingPro;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800 bg-slate-950/95 text-white backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <a
          href={locale === 'ko' ? appPath('ko/') : appPath('')}
          className="flex items-center gap-2.5 text-left focus:outline-none"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base font-bold tracking-tight text-white">{t.brandName}</span>
              <span className="hidden rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-300 ring-1 ring-emerald-500/30 sm:inline-flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                {badgeText}
              </span>
            </div>
            <p className="hidden text-xs text-slate-400 sm:block">{t.brandSub}</p>
          </div>
        </a>

        <nav className="flex items-center gap-2 sm:gap-3">
          {!hasDocument ? (
            <>
              <a
                href={appPath('')}
                className="hidden items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white md:inline-flex"
              >
                {locale === 'ko' ? '제품 소개' : 'Overview'}
              </a>
              <a
                href={appPath('metadata-stripper/')}
                className="hidden items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white md:inline-flex"
              >
                <FileSearch className="h-3.5 w-3.5" />
                {t.nav.openMetadata}
              </a>
              <a
                href={appPath('privacy-proof/')}
                className="hidden rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white md:inline-flex"
              >
                {t.nav.privacyProof}
              </a>
            </>
          ) : (
            onOpenMetadataTab && (
              <button
                type="button"
                onClick={onOpenMetadataTab}
                className="hidden items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-800 sm:inline-flex"
              >
                <FileSearch className="h-3.5 w-3.5 text-emerald-400" />
                {t.nav.openMetadata}
              </button>
            )
          )}

          <button
            type="button"
            onClick={onToggleLocale}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-500 hover:bg-slate-800"
            aria-label="Toggle language"
          >
            <Globe className="h-3.5 w-3.5 text-slate-400" />
            <span>{t.nav.switchLangLabel}</span>
          </button>

          <button
            type="button"
            onClick={onOpenPricing}
            data-testid="open-pricing-btn"
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              license.active
                ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40 hover:bg-emerald-500/30'
                : 'bg-amber-400 text-slate-950 hover:bg-amber-300'
            }`}
          >
            <Crown className="h-3.5 w-3.5" />
            <span>{pricingLabel}</span>
          </button>

          {hasDocument && onQuickExport && (
            <button
              type="button"
              disabled={isExporting}
              onClick={onQuickExport}
              className="hidden items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50 lg:inline-flex"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{t.nav.exportBtn}</span>
            </button>
          )}
        </nav>
      </div>
    </header>
  );
}

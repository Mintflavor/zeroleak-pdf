import { CheckCircle2, XCircle, ShieldAlert, Terminal, HelpCircle, Crown } from 'lucide-react';
import type { TranslationBundle } from '../i18n/translations';
import { MONETIZATION_CONFIG } from '../config/monetization';
import { appPath } from '../lib/routes';

interface SeoContentSectionsProps {
  t: TranslationBundle;
  onOpenPricing: () => void;
}

export function SeoContentSections({ t, onOpenPricing }: SeoContentSectionsProps) {
  return (
    <div className="bg-slate-50 text-slate-900">
      {/* 1. Pixel Burn vs Fake Black Box Comparison */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="text-center">
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {t.seo.comparisonTitle}
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-600 sm:text-base">
            {t.seo.comparisonSub}
          </p>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-rose-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2.5 text-rose-700">
              <XCircle className="h-5 w-5" />
              <h3 className="text-lg font-bold">{t.seo.fakeTitle}</h3>
            </div>
            <p className="mt-2 text-sm text-slate-600">{t.seo.fakeDesc}</p>
            <div className="mt-4 rounded-xl border border-rose-100 bg-rose-50/70 p-4 font-mono text-xs text-slate-700">
              <div className="flex items-center justify-between">
                <span>SSN:</span>
                <span className="rounded bg-slate-950 px-2 py-0.5 text-slate-950 selection:bg-sky-300 selection:text-slate-950">
                  123-45-6789
                </span>
              </div>
              <p className="mt-2 text-[11px] font-semibold text-rose-700">
                Cmd+C =&gt; &quot;123-45-6789&quot; (Leaked)
              </p>
            </div>
            <ul className="mt-4 space-y-2 text-sm text-slate-700">
              {t.seo.fakeBullets.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-emerald-200 bg-white p-6 shadow-sm ring-1 ring-emerald-500/10">
            <div className="flex items-center gap-2.5 text-emerald-700">
              <CheckCircle2 className="h-5 w-5" />
              <h3 className="text-lg font-bold">{t.seo.burnTitle}</h3>
            </div>
            <p className="mt-2 text-sm text-slate-600">{t.seo.burnDesc}</p>
            <div className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50/60 p-4 font-mono text-xs text-slate-700">
              <div className="flex items-center justify-between">
                <span>SSN:</span>
                <span className="inline-block h-4 w-28 rounded-sm bg-slate-950 text-center text-[10px] leading-4 text-white">
                  REDACTED
                </span>
              </div>
              <p className="mt-2 text-[11px] font-semibold text-emerald-700">
                PDF.js Verify =&gt; 0 selectable text chars
              </p>
            </div>
            <ul className="mt-4 space-y-2 text-sm text-slate-700">
              {t.seo.burnBullets.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 2. Supported PII & Checksum Verification Table */}
      <section className="border-y border-slate-200 bg-white py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="text-center">
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              {t.seo.piiTableTitle}
            </h2>
            <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-600">{t.seo.piiTableSub}</p>
          </div>

          <div className="mt-8 overflow-x-auto rounded-2xl border border-slate-200 shadow-sm">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead className="bg-slate-900 text-xs uppercase tracking-wider text-slate-200">
                <tr>
                  <th className="px-4 py-3 font-semibold">Detector</th>
                  <th className="px-4 py-3 font-semibold">Region</th>
                  <th className="px-4 py-3 font-semibold">Validation Algorithm</th>
                  <th className="px-4 py-3 font-semibold">Masked Preview</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {t.seo.piiRows.map((row) => (
                  <tr key={row.type} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-semibold text-slate-900">{row.type}</td>
                    <td className="px-4 py-3">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                        {row.region}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{row.validation}</td>
                    <td className="px-4 py-3 font-mono text-xs text-emerald-700">{row.example}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 3. Transparent Pricing Summary */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="rounded-3xl border border-slate-200 bg-slate-900 p-6 text-white shadow-lg sm:p-10">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 px-3 py-1 text-xs font-semibold text-amber-300">
                <Crown className="h-3.5 w-3.5" />
                ZeroLeak Pro
              </span>
              <h2 className="mt-3 text-2xl font-extrabold sm:text-3xl">{t.pricing.title}</h2>
              <p className="mt-1.5 max-w-xl text-sm text-slate-300">{t.pricing.subtitle}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onOpenPricing}
                className="rounded-xl bg-amber-400 px-5 py-3 text-sm font-bold text-slate-950 transition hover:bg-amber-300"
              >
                {MONETIZATION_CONFIG.billingPaused
                  ? `${t.pricing.lifetimeTitle} · ${t.pricing.comingSoonCta}`
                  : `${t.pricing.lifetimeCta} · ${MONETIZATION_CONFIG.prices.lifetimeKrw}`}
              </button>
              <button
                type="button"
                onClick={onOpenPricing}
                className="rounded-xl border border-slate-600 bg-slate-800 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-700"
              >
                {MONETIZATION_CONFIG.billingPaused
                  ? `${t.pricing.monthlyTitle} · ${t.pricing.comingSoonCta}`
                  : t.pricing.monthlyCta}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 4. 10-Second DevTools Proof + FAQ */}
      <section className="mx-auto grid max-w-6xl gap-8 px-4 pb-16 sm:px-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2 text-slate-900">
            <Terminal className="h-5 w-5 text-emerald-600" />
            <h2 className="text-lg font-bold">{t.seo.devtoolsTitle}</h2>
          </div>
          <ol className="mt-4 space-y-3 text-sm text-slate-700">
            {t.seo.devtoolsSteps.map((step, i) => (
              <li key={step} className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">
                  {i + 1}
                </span>
                <span className="pt-0.5">{step}</span>
              </li>
            ))}
          </ol>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2 text-slate-900">
            <HelpCircle className="h-5 w-5 text-emerald-600" />
            <h2 className="text-lg font-bold">{t.seo.faqTitle}</h2>
          </div>
          <div className="mt-4 space-y-4">
            {t.seo.faqs.map((faq) => (
              <details key={faq.q} className="group rounded-xl border border-slate-200 p-3.5">
                <summary className="cursor-pointer list-none font-semibold text-slate-900">
                  {faq.q}
                </summary>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{faq.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs text-slate-500 sm:flex-row sm:px-6">
          <p>{t.seo.footerCopy}</p>
          <div className="flex flex-wrap items-center gap-4 font-medium text-slate-700">
            <a href={appPath('')} className="hover:text-emerald-700">
              {t.seo.footerLinks.home}
            </a>
            <a href={appPath('ko/')} className="hover:text-emerald-700">
              {t.seo.footerLinks.korean}
            </a>
            <a href={appPath('metadata-stripper/')} className="hover:text-emerald-700">
              {t.seo.footerLinks.metadata}
            </a>
            <a href={appPath('privacy-proof/')} className="hover:text-emerald-700">
              {t.seo.footerLinks.proof}
            </a>
            <a href={appPath('privacy.html')} className="hover:text-emerald-700">
              {t.seo.footerLinks.privacy}
            </a>
            <a href={appPath('terms.html')} className="hover:text-emerald-700">
              {t.seo.footerLinks.terms}
            </a>
            <a href={appPath('licenses.html')} className="hover:text-emerald-700">
              {t.seo.footerLinks.licenses}
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

import { useState } from 'react';
import {
  CheckSquare,
  Crown,
  Download,
  FileArchive,
  Lock,
  Plus,
  Square,
  Trash2,
} from 'lucide-react';
import { MONETIZATION_CONFIG } from '../../config/monetization';
import type { TranslationBundle } from '../../i18n/translations';
import type {
  CompressionFormat,
  CustomRule,
  LicenseState,
  PiiCategory,
  RedactionFillColor,
  RedactionStyle,
} from '../../types/redaction';

interface WorkspaceRightSidebarProps {
  t: TranslationBundle;
  enabledCategories: Set<PiiCategory>;
  categoryCounts: Record<PiiCategory, number>;
  customRules: CustomRule[];
  redactionStyle: RedactionStyle;
  dpi: 150 | 250 | 300;
  format: CompressionFormat;
  license: LicenseState;
  batchQueueLength: number;
  isFreeTruncated: boolean;
  isExporting: boolean;
  exportProgress: { current: number; total: number } | null;
  onToggleCategory: (cat: PiiCategory) => void;
  onToggleAllCategories: (enable: boolean) => void;
  onAddCustomRule: (pattern: string, isRegex: boolean) => void;
  onRemoveCustomRule: (id: string) => void;
  onApplyPreset: (preset: 'hr' | 'legal' | 'devops') => void;
  onChangeStyle: (style: RedactionStyle) => void;
  onChangeDpi: (dpi: 150 | 250 | 300) => void;
  onChangeFormat: (fmt: CompressionFormat) => void;
  onBurnAndExport: () => void;
  onBurnBatchZip: () => void;
  onOpenPricing: () => void;
}

const KOREAN_CATEGORIES: PiiCategory[] = ['kr_rrn', 'kr_bizno', 'kr_phone'];
const GLOBAL_CATEGORIES: PiiCategory[] = [
  'email',
  'credit_card',
  'us_ssn',
  'intl_phone',
  'iban',
  'ipv4',
  'api_key',
];

function CategoryToggleList({
  t,
  categories,
  enabledCategories,
  categoryCounts,
  compact = false,
  onToggleCategory,
}: {
  t: TranslationBundle;
  categories: PiiCategory[];
  enabledCategories: Set<PiiCategory>;
  categoryCounts: Record<PiiCategory, number>;
  compact?: boolean;
  onToggleCategory: (cat: PiiCategory) => void;
}) {
  return (
    <div className="mt-2 space-y-1.5">
      {categories.map((cat) => {
        const enabled = enabledCategories.has(cat);
        const count = categoryCounts[cat] ?? 0;
        const iconSizeClass = compact ? 'h-3.5 w-3.5' : 'h-4 w-4';
        const enabledBgClass = compact
          ? 'border-emerald-200 bg-emerald-50/50 text-slate-900'
          : 'border-emerald-200 bg-emerald-50/60 text-slate-900';
        const badgeClass =
          !compact || count > 0 ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-500';

        return (
          <button
            key={cat}
            type="button"
            onClick={() => onToggleCategory(cat)}
            className={`flex w-full items-center justify-between rounded-lg border px-2.5 ${
              compact ? 'py-1.5' : 'py-2'
            } text-xs transition ${
              enabled ? enabledBgClass : 'border-slate-200 bg-white text-slate-500'
            }`}
          >
            <span className="flex items-center gap-2 font-medium">
              {enabled ? (
                <CheckSquare className={`${iconSizeClass} text-emerald-600`} />
              ) : (
                <Square className={`${iconSizeClass} text-slate-400`} />
              )}
              <span>{t.categories[cat]}</span>
            </span>
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${badgeClass}`}>
              {count}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function WorkspaceRightSidebar({
  t,
  enabledCategories,
  categoryCounts,
  customRules,
  redactionStyle,
  dpi,
  format,
  license,
  batchQueueLength,
  isFreeTruncated,
  isExporting,
  exportProgress,
  onToggleCategory,
  onToggleAllCategories,
  onAddCustomRule,
  onRemoveCustomRule,
  onApplyPreset,
  onChangeStyle,
  onChangeDpi,
  onChangeFormat,
  onBurnAndExport,
  onBurnBatchZip,
  onOpenPricing,
}: WorkspaceRightSidebarProps) {
  const [customPattern, setCustomPattern] = useState('');
  const [customIsRegex, setCustomIsRegex] = useState(false);

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customPattern.trim()) return;
    if (!license.active && customRules.length >= MONETIZATION_CONFIG.freeLimits.maxCustomTerms) {
      onOpenPricing();
      return;
    }
    onAddCustomRule(customPattern.trim(), customIsRegex);
    setCustomPattern('');
  };

  return (
    <aside className="studio-scroll flex w-full shrink-0 flex-col overflow-y-auto border-t border-slate-200 bg-white p-4 lg:w-80 lg:border-l lg:border-t-0">
      <div className="space-y-5">
        {/* Korean PII */}
        <div>
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
              {t.workspace.rightPanel.koreanPiiTitle}
            </h3>
            <div className="flex gap-2 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => onToggleAllCategories(true)}
                className="text-emerald-700 hover:underline"
              >
                {t.workspace.rightPanel.selectAll}
              </button>
              <button
                type="button"
                onClick={() => onToggleAllCategories(false)}
                className="text-slate-500 hover:underline"
              >
                {t.workspace.rightPanel.deselectAll}
              </button>
            </div>
          </div>
          <CategoryToggleList
            t={t}
            categories={KOREAN_CATEGORIES}
            enabledCategories={enabledCategories}
            categoryCounts={categoryCounts}
            onToggleCategory={onToggleCategory}
          />
        </div>

        {/* Global & Developer PII */}
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
            {t.workspace.rightPanel.globalPiiTitle}
          </h3>
          <CategoryToggleList
            t={t}
            categories={GLOBAL_CATEGORIES}
            enabledCategories={enabledCategories}
            categoryCounts={categoryCounts}
            compact
            onToggleCategory={onToggleCategory}
          />
        </div>

        {/* Custom Keyword / Regex */}
        <div className="border-t border-slate-200 pt-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
            {t.workspace.rightPanel.customTitle}
          </h3>
          <form onSubmit={handleCustomSubmit} className="mt-2 space-y-2">
            <div className="flex gap-1.5">
              <input
                type="text"
                value={customPattern}
                onChange={(e) => setCustomPattern(e.target.value)}
                placeholder={t.workspace.rightPanel.customPlaceholder}
                className="min-w-0 flex-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-emerald-500 focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{t.workspace.rightPanel.customAddBtn}</span>
              </button>
            </div>
            <label className="flex items-center gap-1.5 text-[11px] text-slate-600">
              <input
                type="checkbox"
                checked={customIsRegex}
                onChange={(e) => setCustomIsRegex(e.target.checked)}
              />
              <span>{t.workspace.rightPanel.customRegexLabel}</span>
            </label>
          </form>

          {customRules.length > 0 && (
            <div className="mt-2 space-y-1">
              {customRules.map((rule) => (
                <div
                  key={rule.id}
                  className="flex items-center justify-between rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs"
                >
                  <span className="truncate font-mono text-[11px] text-slate-800">
                    {rule.isRegex ? `/${rule.pattern}/` : rule.pattern}
                  </span>
                  <button
                    type="button"
                    onClick={() => onRemoveCustomRule(rule.id)}
                    className="text-slate-400 hover:text-rose-600"
                    aria-label="Remove rule"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {!license.active && (
            <p className="mt-1.5 text-[11px] text-slate-500">
              {t.workspace.rightPanel.customFreeCapNotice}
            </p>
          )}
        </div>

        {/* One-Click Presets */}
        <div className="border-t border-slate-200 pt-4">
          <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-800">
            <span>{t.workspace.rightPanel.presetTitle}</span>
            {!license.active && <Crown className="h-3.5 w-3.5 text-amber-500" />}
          </h3>
          <div className="mt-2 grid grid-cols-3 gap-1.5 text-[11px] font-semibold">
            {(['hr', 'legal', 'devops'] as const).map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => (license.active ? onApplyPreset(preset) : onOpenPricing())}
                className="flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-slate-700 hover:bg-slate-100"
              >
                {!license.active && <Lock className="h-3 w-3 text-amber-500" />}
                <span className="uppercase">{preset}</span>
              </button>
            ))}
          </div>
          {!license.active && (
            <p className="mt-1 text-[11px] text-slate-500">
              {t.workspace.rightPanel.presetProNotice}
            </p>
          )}
        </div>

        {/* Output Settings */}
        <div className="border-t border-slate-200 pt-4 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
            {t.workspace.rightPanel.outputTitle}
          </h3>

          <div>
            <span className="text-[11px] font-semibold text-slate-600">
              {t.workspace.rightPanel.fillColor}
            </span>
            <div className="mt-1 grid grid-cols-3 gap-1.5 text-xs">
              {(
                [
                  ['#000000', t.workspace.rightPanel.colorBlack],
                  ['#FFFFFF', t.workspace.rightPanel.colorWhite],
                  ['#1e293b', t.workspace.rightPanel.colorSlate],
                ] as Array<[RedactionFillColor, string]>
              ).map(([color, label]) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => onChangeStyle({ ...redactionStyle, fillColor: color })}
                  className={`flex items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 font-medium ${
                    redactionStyle.fillColor === color
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                      : 'border-slate-200 text-slate-700'
                  }`}
                >
                  <span
                    className="h-3 w-3 rounded-sm border border-slate-300"
                    style={{ backgroundColor: color }}
                  />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={redactionStyle.showStamp}
                onChange={(e) =>
                  onChangeStyle({ ...redactionStyle, showStamp: e.target.checked })
                }
              />
              <span>{t.workspace.rightPanel.stampLabel}</span>
            </label>
            {redactionStyle.showStamp && (
              <input
                type="text"
                value={redactionStyle.stampText}
                onChange={(e) =>
                  onChangeStyle({ ...redactionStyle, stampText: e.target.value })
                }
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-mono"
              />
            )}
          </div>

          <div>
            <span className="text-[11px] font-semibold text-slate-600">
              {t.workspace.rightPanel.dpiLabel}
            </span>
            <div className="mt-1 grid grid-cols-3 gap-1.5 text-[11px]">
              {(
                [
                  [150, t.workspace.rightPanel.dpi150Free, false],
                  [250, t.workspace.rightPanel.dpi250Pro, true],
                  [300, t.workspace.rightPanel.dpi300Pro, true],
                ] as Array<[150 | 250 | 300, string, boolean]>
              ).map(([val, label, requiresPro]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => {
                    if (requiresPro && !license.active) {
                      onOpenPricing();
                    } else {
                      onChangeDpi(val);
                    }
                  }}
                  className={`flex items-center justify-center gap-1 rounded-lg border px-1.5 py-1.5 font-semibold ${
                    dpi === val
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                      : 'border-slate-200 text-slate-700'
                  }`}
                >
                  {requiresPro && !license.active && <Lock className="h-3 w-3 text-amber-500" />}
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="text-[11px] font-semibold text-slate-600">
              {t.workspace.rightPanel.formatLabel}
            </span>
            <div className="mt-1 grid grid-cols-2 gap-1.5 text-xs">
              <button
                type="button"
                onClick={() => onChangeFormat('jpeg')}
                className={`rounded-lg border py-1.5 font-medium ${
                  format === 'jpeg'
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                    : 'border-slate-200 text-slate-700'
                }`}
              >
                {t.workspace.rightPanel.formatJpeg}
              </button>
              <button
                type="button"
                onClick={() => onChangeFormat('png')}
                className={`rounded-lg border py-1.5 font-medium ${
                  format === 'png'
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                    : 'border-slate-200 text-slate-700'
                }`}
              >
                {t.workspace.rightPanel.formatPng}
              </button>
            </div>
          </div>
        </div>

        {/* Primary Burn & Export CTA */}
        <div className="border-t border-slate-200 pt-4 space-y-2.5">
          {isFreeTruncated && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <p>{t.workspace.rightPanel.freeLimitBanner}</p>
              <button
                type="button"
                onClick={onOpenPricing}
                className="mt-1.5 inline-flex items-center gap-1 font-bold text-amber-800 underline"
              >
                <Crown className="h-3.5 w-3.5" />
                <span>{t.workspace.rightPanel.upgradeCta}</span>
              </button>
            </div>
          )}

          <button
            type="button"
            disabled={isExporting}
            onClick={onBurnAndExport}
            data-testid="burn-export-btn"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-500 disabled:opacity-60"
          >
            <Download className="h-4 w-4" />
            <span>
              {exportProgress
                ? `${t.workspace.rightPanel.burningProgress} ${exportProgress.current}/${exportProgress.total}...`
                : isFreeTruncated
                  ? t.workspace.rightPanel.burnFirst3Btn
                  : t.workspace.rightPanel.burnBtn}
            </span>
          </button>

          {batchQueueLength > 1 && (
            <button
              type="button"
              disabled={isExporting}
              onClick={() => (license.active ? onBurnBatchZip() : onOpenPricing())}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-900 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-slate-800 disabled:opacity-60"
            >
              {!license.active && <Lock className="h-3.5 w-3.5 text-amber-400" />}
              <FileArchive className="h-4 w-4" />
              <span>{t.workspace.rightPanel.batchExportBtn}</span>
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}

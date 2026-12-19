import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Undo2,
  Redo2,
  Eye,
  EyeOff,
  Trash2,
  Eraser,
  Lock,
  Plus,
  Download,
  FileArchive,
  Layers,
  FileSearch,
  CheckSquare,
  Square,
  Crown,
} from 'lucide-react';
import type { PDFDocumentProxy } from 'pdfjs-dist/types/src/display/api';
import type { TranslationBundle } from '../i18n/translations';
import { MONETIZATION_CONFIG } from '../config/monetization';
import { renderPageToCanvas } from '../lib/pdfEngine';
import { paintRedactionsOnContext } from '../lib/pdfRedactor';
import type {
  BatchFileItem,
  CompressionFormat,
  CustomRule,
  LicenseState,
  PdfMetadataInfo,
  PiiCategory,
  RedactionBox,
  RedactionFillColor,
  RedactionStyle,
} from '../types/redaction';

interface RedactionWorkspaceProps {
  t: TranslationBundle;
  fileName: string;
  pdfDoc: PDFDocumentProxy;
  metadata: PdfMetadataInfo;
  boxesByPage: Record<number, RedactionBox[]>;
  enabledCategories: Set<PiiCategory>;
  customRules: CustomRule[];
  redactionStyle: RedactionStyle;
  dpi: 150 | 250 | 300;
  format: CompressionFormat;
  license: LicenseState;
  leftTab: 'pages' | 'metadata' | 'batch';
  batchQueue: BatchFileItem[];
  activeBatchId: string;
  canUndo: boolean;
  canRedo: boolean;
  isExporting: boolean;
  exportProgress: { current: number; total: number } | null;
  onChangeLeftTab: (tab: 'pages' | 'metadata' | 'batch') => void;
  onSelectBatchFile: (id: string) => void;
  onAddMoreFiles: (files: File[]) => void;
  onCloseDocument: () => void;
  onToggleCategory: (cat: PiiCategory) => void;
  onToggleAllCategories: (enable: boolean) => void;
  onToggleBox: (pageIndex: number, boxId: string) => void;
  onDeleteBox: (pageIndex: number, boxId: string) => void;
  onAddManualBox: (pageIndex: number, rect: { x: number; y: number; w: number; h: number }) => void;
  onClearPageBoxes: (pageIndex: number) => void;
  onUndo: () => void;
  onRedo: () => void;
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

function PageThumbnail({
  pdfDoc,
  pageIndex,
  isActive,
  boxCount,
  isProLocked,
  pageLabel,
  proBadgeText,
  onSelect,
}: {
  pdfDoc: PDFDocumentProxy;
  pageIndex: number;
  isActive: boolean;
  boxCount: number;
  isProLocked: boolean;
  pageLabel: string;
  proBadgeText: string;
  onSelect: () => void;
}) {
  const thumbRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = thumbRef.current;
    if (!canvas) return;
    let cancelled = false;
    renderPageToCanvas(pdfDoc, pageIndex, canvas, 0.22).catch(() => {
      if (!cancelled) {
        // Ignore thumbnail cancel errors
      }
    });
    return () => {
      cancelled = true;
    };
  }, [pdfDoc, pageIndex]);

  return (
    <button
      type="button"
      onClick={onSelect}
      className={`group relative w-full rounded-xl border p-2 text-left transition ${
        isActive
          ? 'border-emerald-500 bg-emerald-50/70 ring-2 ring-emerald-500/20'
          : 'border-slate-200 bg-white hover:border-slate-300'
      }`}
    >
      <div className="relative overflow-hidden rounded-lg border border-slate-200 bg-white">
        <canvas ref={thumbRef} className="block h-auto w-full" />
        {isProLocked && (
          <span className="absolute right-1.5 top-1.5 inline-flex items-center gap-0.5 rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-950 shadow">
            <Lock className="h-2.5 w-2.5" />
            {proBadgeText}
          </span>
        )}
      </div>
      <div className="mt-1.5 flex items-center justify-between text-xs">
        <span className="font-semibold text-slate-700">
          {pageLabel} {pageIndex + 1}
        </span>
        <span
          className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
            boxCount > 0 ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-500'
          }`}
        >
          {boxCount}
        </span>
      </div>
    </button>
  );
}

export function RedactionWorkspace({
  t,
  fileName,
  pdfDoc,
  metadata,
  boxesByPage,
  enabledCategories,
  customRules,
  redactionStyle,
  dpi,
  format,
  license,
  leftTab,
  batchQueue,
  activeBatchId,
  canUndo,
  canRedo,
  isExporting,
  exportProgress,
  onChangeLeftTab,
  onSelectBatchFile,
  onAddMoreFiles,
  onCloseDocument,
  onToggleCategory,
  onToggleAllCategories,
  onToggleBox,
  onDeleteBox,
  onAddManualBox,
  onClearPageBoxes,
  onUndo,
  onRedo,
  onAddCustomRule,
  onRemoveCustomRule,
  onApplyPreset,
  onChangeStyle,
  onChangeDpi,
  onChangeFormat,
  onBurnAndExport,
  onBurnBatchZip,
  onOpenPricing,
}: RedactionWorkspaceProps) {
  const [activePageIndex, setActivePageIndex] = useState(0);
  const [zoomScale, setZoomScale] = useState<number>(1.15);
  const [previewBurned, setPreviewBurned] = useState(false);
  const [selectedBoxId, setSelectedBoxId] = useState<string | null>(null);
  const [customPattern, setCustomPattern] = useState('');
  const [customIsRegex, setCustomIsRegex] = useState(false);
  const [drawStart, setDrawStart] = useState<{ x: number; y: number } | null>(null);
  const [draftRect, setDraftRect] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [renderVersion, setRenderVersion] = useState(0);

  const stageCanvasRef = useRef<HTMLCanvasElement>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const addFilesInputRef = useRef<HTMLInputElement>(null);

  const currentBoxes = boxesByPage[activePageIndex] ?? [];

  useEffect(() => {
    setActivePageIndex(0);
    setSelectedBoxId(null);
  }, [pdfDoc]);

  useEffect(() => {
    const canvas = stageCanvasRef.current;
    if (!canvas) return;
    let active = true;
    renderPageToCanvas(pdfDoc, activePageIndex, canvas, zoomScale)
      .then(() => {
        if (active) setRenderVersion((v) => v + 1);
      })
      .catch(() => {
        // Ignore cancellation
      });
    return () => {
      active = false;
    };
  }, [pdfDoc, activePageIndex, zoomScale]);

  useEffect(() => {
    if (!previewBurned) return;
    const src = stageCanvasRef.current;
    const dst = previewCanvasRef.current;
    if (!src || !dst || src.width === 0 || src.height === 0) return;

    dst.width = src.width;
    dst.height = src.height;
    const ctx = dst.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(src, 0, 0);
    paintRedactionsOnContext(ctx, dst.width, dst.height, currentBoxes, redactionStyle);
  }, [previewBurned, currentBoxes, redactionStyle, renderVersion]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedBoxId) {
        e.preventDefault();
        onDeleteBox(activePageIndex, selectedBoxId);
        setSelectedBoxId(null);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          onRedo();
        } else {
          onUndo();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedBoxId, activePageIndex, onDeleteBox, onUndo, onRedo]);

  // Aggregate counts by category across all pages
  const categoryCounts: Record<PiiCategory, number> = {
    kr_rrn: 0,
    kr_bizno: 0,
    kr_phone: 0,
    us_ssn: 0,
    credit_card: 0,
    email: 0,
    intl_phone: 0,
    iban: 0,
    ipv4: 0,
    api_key: 0,
    custom: 0,
    manual: 0,
  };
  let totalActiveBoxes = 0;
  for (const list of Object.values(boxesByPage)) {
    for (const box of list) {
      categoryCounts[box.category] = (categoryCounts[box.category] || 0) + 1;
      if (box.enabled) totalActiveBoxes += 1;
    }
  }

  const getNormalizedPoint = (clientX: number, clientY: number) => {
    const el = overlayRef.current;
    if (!el) return { x: 0, y: 0 };
    const rect = el.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (clientX - rect.left) / Math.max(1, rect.width)));
    const y = Math.min(1, Math.max(0, (clientY - rect.top) / Math.max(1, rect.height)));
    return { x, y };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (previewBurned) return;
    if ((e.target as HTMLElement).closest('[data-redaction-box="true"]')) return;
    setSelectedBoxId(null);
    const pt = getNormalizedPoint(e.clientX, e.clientY);
    setDrawStart(pt);
    setDraftRect({ x: pt.x, y: pt.y, w: 0, h: 0 });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!drawStart) return;
    const pt = getNormalizedPoint(e.clientX, e.clientY);
    setDraftRect({
      x: Math.min(drawStart.x, pt.x),
      y: Math.min(drawStart.y, pt.y),
      w: Math.abs(pt.x - drawStart.x),
      h: Math.abs(pt.y - drawStart.y),
    });
  };

  const handlePointerUp = () => {
    if (drawStart && draftRect && draftRect.w >= 0.015 && draftRect.h >= 0.01) {
      onAddManualBox(activePageIndex, draftRect);
    }
    setDrawStart(null);
    setDraftRect(null);
  };

  const isFreeTruncated = !license.active && pdfDoc.numPages > MONETIZATION_CONFIG.freeLimits.maxPages;

  const metadataRows: Array<[string, string, boolean]> = [
    [t.workspace.metadataFields.title, metadata.title || t.workspace.emptyValue, Boolean(metadata.title)],
    [t.workspace.metadataFields.author, metadata.author || t.workspace.emptyValue, Boolean(metadata.author)],
    [t.workspace.metadataFields.subject, metadata.subject || t.workspace.emptyValue, Boolean(metadata.subject)],
    [t.workspace.metadataFields.keywords, metadata.keywords || t.workspace.emptyValue, Boolean(metadata.keywords)],
    [t.workspace.metadataFields.creator, metadata.creator || t.workspace.emptyValue, Boolean(metadata.creator)],
    [t.workspace.metadataFields.producer, metadata.producer || t.workspace.emptyValue, Boolean(metadata.producer)],
    [t.workspace.metadataFields.creationDate, metadata.creationDate || t.workspace.emptyValue, Boolean(metadata.creationDate)],
    [t.workspace.metadataFields.modDate, metadata.modDate || t.workspace.emptyValue, Boolean(metadata.modDate)],
    [
      t.workspace.metadataFields.xmp,
      metadata.hasXmpMetadata ? t.workspace.detectedYes : t.workspace.detectedNo,
      metadata.hasXmpMetadata,
    ],
    [
      t.workspace.metadataFields.annotations,
      metadata.annotationCount > 0 ? `${metadata.annotationCount}` : t.workspace.detectedNo,
      metadata.annotationCount > 0,
    ],
  ];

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
    <div className="flex min-h-[calc(100vh-64px)] flex-col bg-slate-100 lg:h-[calc(100vh-64px)] lg:flex-row">
      {/* LEFT SIDEBAR: Thumbnails, Metadata, Batch */}
      <aside className="flex w-full shrink-0 flex-col border-b border-slate-200 bg-white lg:w-72 lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between border-b border-slate-200 px-3 py-2.5">
          <button
            type="button"
            onClick={onCloseDocument}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{t.workspace.backToHome}</span>
          </button>

          <input
            ref={addFilesInputRef}
            type="file"
            accept=".pdf,application/pdf"
            multiple
            className="hidden"
            onChange={(e) => {
              const files = Array.from(e.target.files ?? []);
              if (files.length > 0) onAddMoreFiles(files);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => addFilesInputRef.current?.click()}
            className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            {t.workspace.addFiles}
          </button>
        </div>

        <div className="grid grid-cols-3 border-b border-slate-200 bg-slate-50 p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => onChangeLeftTab('pages')}
            className={`flex items-center justify-center gap-1 rounded-lg py-1.5 transition ${
              leftTab === 'pages' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>{t.workspace.tabs.pages}</span>
          </button>
          <button
            type="button"
            data-testid="tab-metadata"
            onClick={() => onChangeLeftTab('metadata')}
            className={`flex items-center justify-center gap-1 rounded-lg py-1.5 transition ${
              leftTab === 'metadata' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <FileSearch className="h-3.5 w-3.5" />
            <span>{t.workspace.tabs.metadata}</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeLeftTab('batch')}
            className={`flex items-center justify-center gap-1 rounded-lg py-1.5 transition ${
              leftTab === 'batch' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <FileArchive className="h-3.5 w-3.5" />
            <span>
              {t.workspace.tabs.batch} ({batchQueue.length})
            </span>
          </button>
        </div>

        <div className="studio-scroll flex-1 overflow-y-auto p-3">
          {leftTab === 'pages' && (
            <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-1">
              {Array.from({ length: pdfDoc.numPages }, (_, idx) => (
                <PageThumbnail
                  key={`${fileName}-thumb-${idx}`}
                  pdfDoc={pdfDoc}
                  pageIndex={idx}
                  isActive={activePageIndex === idx}
                  boxCount={(boxesByPage[idx] ?? []).filter((b) => b.enabled).length}
                  isProLocked={!license.active && idx >= MONETIZATION_CONFIG.freeLimits.maxPages}
                  pageLabel={t.workspace.pageLabel}
                  proBadgeText={t.workspace.proPageLock}
                  onSelect={() => setActivePageIndex(idx)}
                />
              ))}
            </div>
          )}

          {leftTab === 'metadata' && (
            <div className="space-y-3" data-testid="metadata-inspector-panel">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                  {t.workspace.metadataTitle}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">
                  {t.workspace.metadataDesc}
                </p>
              </div>
              <div className="space-y-2">
                {metadataRows.map(([label, value, dirty]) => (
                  <div
                    key={label}
                    className={`rounded-lg border p-2 text-xs ${
                      dirty ? 'border-amber-200 bg-amber-50/70' : 'border-slate-200 bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-700">{label}</span>
                      {dirty && (
                        <span className="rounded bg-amber-200/80 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                          WIPE
                        </span>
                      )}
                    </div>
                    <p className="mt-1 break-all font-mono text-[11px] text-slate-700">{value}</p>
                  </div>
                ))}
              </div>
              <p className="rounded-lg bg-emerald-50 p-2.5 text-[11px] font-medium text-emerald-800">
                {t.workspace.metadataCleanNote}
              </p>
            </div>
          )}

          {leftTab === 'batch' && (
            <div className="space-y-2.5">
              {batchQueue.map((item) => {
                const activeCount = Object.values(item.boxesByPage)
                  .flat()
                  .filter((b) => b.enabled).length;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectBatchFile(item.id)}
                    className={`w-full rounded-xl border p-2.5 text-left text-xs transition ${
                      item.id === activeBatchId
                        ? 'border-emerald-500 bg-emerald-50/60'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="truncate font-semibold text-slate-900">{item.fileName}</div>
                    <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
                      <span>{item.pageCount} pages</span>
                      <span>
                        {activeCount} {t.workspace.rightPanel.activeMatches}
                      </span>
                    </div>
                  </button>
                );
              })}

              <button
                type="button"
                disabled={isExporting}
                onClick={() => (license.active ? onBurnBatchZip() : onOpenPricing())}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {!license.active && <Lock className="h-3.5 w-3.5 text-amber-400" />}
                <FileArchive className="h-3.5 w-3.5" />
                <span>{t.workspace.rightPanel.batchExportBtn}</span>
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* CENTER STAGE: Interactive Redaction Canvas */}
      <main className="flex flex-1 flex-col overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-2">
          <div className="flex items-center gap-2 text-xs">
            <span className="max-w-[180px] truncate font-bold text-slate-900">{fileName}</span>
            <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-slate-600">
              {activePageIndex + 1} / {pdfDoc.numPages}
            </span>
            <span
              data-testid="active-matches-count"
              className="rounded-full bg-emerald-100 px-2 py-0.5 font-semibold text-emerald-800"
            >
              {totalActiveBoxes} {t.workspace.rightPanel.activeMatches}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs">
              {[0.75, 1.0, 1.15, 1.5].map((z) => (
                <button
                  key={z}
                  type="button"
                  onClick={() => setZoomScale(z)}
                  className={`rounded-md px-2 py-1 font-medium ${
                    zoomScale === z ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  {z === 1.15 ? t.workspace.toolbar.zoomFit : `${Math.round(z * 100)}%`}
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={!canUndo}
              onClick={onUndo}
              title={t.workspace.toolbar.undo}
              className="rounded-lg border border-slate-200 p-1.5 text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              <Undo2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={!canRedo}
              onClick={onRedo}
              title={t.workspace.toolbar.redo}
              className="rounded-lg border border-slate-200 p-1.5 text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              <Redo2 className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setPreviewBurned((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                previewBurned
                  ? 'border-emerald-600 bg-emerald-600 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {previewBurned ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              <span>{t.workspace.toolbar.previewBurned}</span>
            </button>

            {selectedBoxId && (
              <button
                type="button"
                onClick={() => {
                  onDeleteBox(activePageIndex, selectedBoxId);
                  setSelectedBoxId(null);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{t.workspace.toolbar.deleteSelected}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onClearPageBoxes(activePageIndex)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              <Eraser className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t.workspace.toolbar.clearPage}</span>
            </button>
          </div>
        </div>

        <div className="bg-slate-100 px-4 py-1.5 text-center text-[11px] font-medium text-slate-500">
          {t.workspace.toolbar.drawHint}
        </div>

        <div className="studio-scroll flex flex-1 items-start justify-center overflow-auto p-4 sm:p-6">
          <div className="relative inline-block shadow-xl ring-1 ring-slate-300">
            <canvas
              ref={stageCanvasRef}
              className={`block max-w-full bg-white ${previewBurned ? 'hidden' : ''}`}
            />
            <canvas
              ref={previewCanvasRef}
              className={`block max-w-full bg-white ${previewBurned ? '' : 'hidden'}`}
            />

            {!previewBurned && (
              <div
                ref={overlayRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                className="absolute inset-0 cursor-crosshair select-none touch-none"
              >
                {currentBoxes.map((box) => {
                  const isSelected = selectedBoxId === box.id;
                  return (
                    <button
                      key={box.id}
                      type="button"
                      data-redaction-box="true"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedBoxId(box.id);
                        onToggleBox(activePageIndex, box.id);
                      }}
                      title={`${t.categories[box.category]}: ${box.maskedPreview}`}
                      style={{
                        left: `${box.x * 100}%`,
                        top: `${box.y * 100}%`,
                        width: `${box.w * 100}%`,
                        height: `${box.h * 100}%`,
                      }}
                      className={`absolute transition ${
                        box.enabled
                          ? 'border border-emerald-400 bg-slate-950/85 hover:bg-slate-950/95'
                          : 'border border-dashed border-slate-500 bg-slate-300/25 hover:bg-slate-400/30'
                      } ${isSelected ? 'ring-2 ring-sky-400 ring-offset-1' : ''}`}
                    >
                      <span className="sr-only">
                        {box.category} {box.maskedPreview}
                      </span>
                    </button>
                  );
                })}

                {draftRect && (
                  <div
                    style={{
                      left: `${draftRect.x * 100}%`,
                      top: `${draftRect.y * 100}%`,
                      width: `${draftRect.w * 100}%`,
                      height: `${draftRect.h * 100}%`,
                    }}
                    className="pointer-events-none absolute border-2 border-emerald-500 bg-emerald-400/25"
                  />
                )}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* RIGHT SIDEBAR: PII Controls, Custom Rules, Output Settings */}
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
            <div className="mt-2 space-y-1.5">
              {KOREAN_CATEGORIES.map((cat) => {
                const enabled = enabledCategories.has(cat);
                const count = categoryCounts[cat] ?? 0;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => onToggleCategory(cat)}
                    className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-2 text-xs transition ${
                      enabled
                        ? 'border-emerald-200 bg-emerald-50/60 text-slate-900'
                        : 'border-slate-200 bg-white text-slate-500'
                    }`}
                  >
                    <span className="flex items-center gap-2 font-medium">
                      {enabled ? (
                        <CheckSquare className="h-4 w-4 text-emerald-600" />
                      ) : (
                        <Square className="h-4 w-4 text-slate-400" />
                      )}
                      <span>{t.categories[cat]}</span>
                    </span>
                    <span className="rounded-full bg-slate-900 px-2 py-0.5 text-[10px] font-bold text-white">
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Global & Developer PII */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
              {t.workspace.rightPanel.globalPiiTitle}
            </h3>
            <div className="mt-2 space-y-1.5">
              {GLOBAL_CATEGORIES.map((cat) => {
                const enabled = enabledCategories.has(cat);
                const count = categoryCounts[cat] ?? 0;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => onToggleCategory(cat)}
                    className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-1.5 text-xs transition ${
                      enabled
                        ? 'border-emerald-200 bg-emerald-50/50 text-slate-900'
                        : 'border-slate-200 bg-white text-slate-500'
                    }`}
                  >
                    <span className="flex items-center gap-2 font-medium">
                      {enabled ? (
                        <CheckSquare className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Square className="h-3.5 w-3.5 text-slate-400" />
                      )}
                      <span>{t.categories[cat]}</span>
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        count > 0 ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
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

            {batchQueue.length > 1 && (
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
    </div>
  );
}

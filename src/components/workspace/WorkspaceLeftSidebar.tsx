import { useEffect, useRef } from 'react';
import { ArrowLeft, FileArchive, FileSearch, Layers, Lock } from 'lucide-react';
import type { PDFDocumentProxy } from 'pdfjs-dist/types/src/display/api';
import { MONETIZATION_CONFIG } from '../../config/monetization';
import type { TranslationBundle } from '../../i18n/translations';
import { renderPageToCanvas } from '../../lib/pdfEngine';
import type {
  BatchFileItem,
  LicenseState,
  PdfMetadataInfo,
  RedactionBox,
} from '../../types/redaction';

interface WorkspaceLeftSidebarProps {
  t: TranslationBundle;
  fileName: string;
  pdfDoc: PDFDocumentProxy;
  metadata: PdfMetadataInfo;
  boxesByPage: Record<number, RedactionBox[]>;
  license: LicenseState;
  leftTab: 'pages' | 'metadata' | 'batch';
  activePageIndex: number;
  batchQueue: BatchFileItem[];
  activeBatchId: string;
  isExporting: boolean;
  onChangeLeftTab: (tab: 'pages' | 'metadata' | 'batch') => void;
  onSelectPage: (pageIndex: number) => void;
  onSelectBatchFile: (id: string) => void;
  onAddMoreFiles: (files: File[]) => void;
  onCloseDocument: () => void;
  onBurnBatchZip: () => void;
  onOpenPricing: () => void;
}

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

export function WorkspaceLeftSidebar({
  t,
  fileName,
  pdfDoc,
  metadata,
  boxesByPage,
  license,
  leftTab,
  activePageIndex,
  batchQueue,
  activeBatchId,
  isExporting,
  onChangeLeftTab,
  onSelectPage,
  onSelectBatchFile,
  onAddMoreFiles,
  onCloseDocument,
  onBurnBatchZip,
  onOpenPricing,
}: WorkspaceLeftSidebarProps) {
  const addFilesInputRef = useRef<HTMLInputElement>(null);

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

  return (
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
                onSelect={() => onSelectPage(idx)}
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
  );
}

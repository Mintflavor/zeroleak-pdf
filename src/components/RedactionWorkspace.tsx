import { useEffect, useRef, useState } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist/types/src/display/api';
import { MONETIZATION_CONFIG } from '../config/monetization';
import type { TranslationBundle } from '../i18n/translations';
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
  RedactionStyle,
} from '../types/redaction';
import { WorkspaceLeftSidebar } from './workspace/WorkspaceLeftSidebar';
import { WorkspaceRightSidebar } from './workspace/WorkspaceRightSidebar';
import { WorkspaceStage } from './workspace/WorkspaceStage';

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
  const [renderVersion, setRenderVersion] = useState(0);

  const stageCanvasRef = useRef<HTMLCanvasElement>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);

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

  const isFreeTruncated = !license.active && pdfDoc.numPages > MONETIZATION_CONFIG.freeLimits.maxPages;

  return (
    <div className="flex min-h-[calc(100vh-64px)] flex-col bg-slate-100 lg:h-[calc(100vh-64px)] lg:flex-row">
      <WorkspaceLeftSidebar
        t={t}
        fileName={fileName}
        pdfDoc={pdfDoc}
        metadata={metadata}
        boxesByPage={boxesByPage}
        license={license}
        leftTab={leftTab}
        activePageIndex={activePageIndex}
        batchQueue={batchQueue}
        activeBatchId={activeBatchId}
        isExporting={isExporting}
        onChangeLeftTab={onChangeLeftTab}
        onSelectPage={setActivePageIndex}
        onSelectBatchFile={onSelectBatchFile}
        onAddMoreFiles={onAddMoreFiles}
        onCloseDocument={onCloseDocument}
        onBurnBatchZip={onBurnBatchZip}
        onOpenPricing={onOpenPricing}
      />

      <WorkspaceStage
        t={t}
        fileName={fileName}
        numPages={pdfDoc.numPages}
        activePageIndex={activePageIndex}
        totalActiveBoxes={totalActiveBoxes}
        currentBoxes={currentBoxes}
        zoomScale={zoomScale}
        previewBurned={previewBurned}
        selectedBoxId={selectedBoxId}
        canUndo={canUndo}
        canRedo={canRedo}
        stageCanvasRef={stageCanvasRef}
        previewCanvasRef={previewCanvasRef}
        onChangeZoomScale={setZoomScale}
        onTogglePreviewBurned={() => setPreviewBurned((v) => !v)}
        onSelectBox={setSelectedBoxId}
        onToggleBox={onToggleBox}
        onDeleteBox={onDeleteBox}
        onAddManualBox={onAddManualBox}
        onClearPageBoxes={onClearPageBoxes}
        onUndo={onUndo}
        onRedo={onRedo}
      />

      <WorkspaceRightSidebar
        t={t}
        enabledCategories={enabledCategories}
        categoryCounts={categoryCounts}
        customRules={customRules}
        redactionStyle={redactionStyle}
        dpi={dpi}
        format={format}
        license={license}
        batchQueueLength={batchQueue.length}
        isFreeTruncated={isFreeTruncated}
        isExporting={isExporting}
        exportProgress={exportProgress}
        onToggleCategory={onToggleCategory}
        onToggleAllCategories={onToggleAllCategories}
        onAddCustomRule={onAddCustomRule}
        onRemoveCustomRule={onRemoveCustomRule}
        onApplyPreset={onApplyPreset}
        onChangeStyle={onChangeStyle}
        onChangeDpi={onChangeDpi}
        onChangeFormat={onChangeFormat}
        onBurnAndExport={onBurnAndExport}
        onBurnBatchZip={onBurnBatchZip}
        onOpenPricing={onOpenPricing}
      />
    </div>
  );
}

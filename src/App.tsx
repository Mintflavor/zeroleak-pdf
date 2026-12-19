import { useCallback, useEffect, useRef, useState } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist/types/src/display/api';
import { Header } from './components/Header';
import { LandingHero } from './components/LandingHero';
import { RedactionWorkspace } from './components/RedactionWorkspace';
import { VerificationModal } from './components/VerificationModal';
import { PricingModal } from './components/PricingModal';
import { AdSlot } from './components/AdSlot';
import { SeoContentSections } from './components/SeoContentSections';
import { MONETIZATION_CONFIG } from './config/monetization';
import { TRANSLATIONS } from './i18n/translations';
import { loadStoredLicense } from './lib/license';
import { extractMetadata, extractPageTextItems, loadPdfDocument } from './lib/pdfEngine';
import {
  buildAuditCertificatePdf,
  buildBatchZip,
  buildVerificationJsonPayload,
  burnAndRebuildPdf,
  verifyRedactedPdf,
} from './lib/pdfRedactor';
import {
  createHistoryState,
  pushHistorySnapshot,
  redoHistory,
  undoHistory,
  type RedactionHistoryState,
} from './lib/redactionHistory';
import { generateConfidentialSamplePdf } from './lib/samplePdf';
import { mapTextItemsToBoxes } from './lib/textMapper';
import type {
  BatchFileItem,
  CompressionFormat,
  CustomRule,
  LicenseState,
  Locale,
  PdfMetadataInfo,
  PiiCategory,
  RawTextItem,
  RedactionBox,
  RedactionStyle,
  VerificationReport,
} from './types/redaction';

declare global {
  interface Window {
    __INITIAL_LOCALE__?: Locale;
    __INITIAL_TAB__?: 'pages' | 'metadata' | 'batch';
  }
}

const DEFAULT_CATEGORIES: PiiCategory[] = [
  'kr_rrn',
  'kr_bizno',
  'kr_phone',
  'us_ssn',
  'credit_card',
  'email',
  'intl_phone',
  'iban',
  'ipv4',
  'api_key',
  'custom',
];

interface CachedPageText {
  items: RawTextItem[];
  pageWidth: number;
  pageHeight: number;
}

function withPdfSuffix(fileName: string, suffix: string): string {
  return fileName.replace(/\.pdf$/i, '') + suffix;
}

function triggerFileDownload(bytes: Uint8Array, fileName: string, mimeType: string): void {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy.buffer], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

async function scanAllPagesText(
  doc: PDFDocumentProxy,
): Promise<Record<number, CachedPageText>> {
  const cache: Record<number, CachedPageText> = {};
  for (let i = 0; i < doc.numPages; i += 1) {
    cache[i] = await extractPageTextItems(doc, i);
  }
  return cache;
}

function buildAutoBoxesFromCache(
  cache: Record<number, CachedPageText>,
  enabledCategories: Set<PiiCategory>,
  customRules: CustomRule[],
): Record<number, RedactionBox[]> {
  const result: Record<number, RedactionBox[]> = {};
  for (const [pageKey, pageData] of Object.entries(cache)) {
    const pageIndex = Number(pageKey);
    result[pageIndex] = mapTextItemsToBoxes(
      pageData.items,
      pageData.pageWidth,
      pageData.pageHeight,
      pageIndex,
      enabledCategories,
      customRules,
    );
  }
  return result;
}

export function App() {
  const rootDataset =
    typeof document !== 'undefined' ? document.getElementById('root')?.dataset : undefined;
  const initialLocale: Locale =
    (typeof window !== 'undefined' && window.__INITIAL_LOCALE__ === 'ko') ||
    rootDataset?.locale === 'ko'
      ? 'ko'
      : 'en';
  const initialTab =
    (typeof window !== 'undefined' && window.__INITIAL_TAB__ === 'metadata') ||
    rootDataset?.tab === 'metadata'
      ? 'metadata'
      : 'pages';

  const [locale, setLocale] = useState<Locale>(initialLocale);
  const t = TRANSLATIONS[locale];

  const [license, setLicense] = useState<LicenseState>(() => loadStoredLicense());
  const [isPricingOpen, setIsPricingOpen] = useState(false);

  const [batchQueue, setBatchQueue] = useState<BatchFileItem[]>([]);
  const [activeBatchId, setActiveBatchId] = useState<string>('');
  const [activePdfDoc, setActivePdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [activeFileName, setActiveFileName] = useState('');
  const [activeMetadata, setActiveMetadata] = useState<PdfMetadataInfo | null>(null);

  const [history, setHistory] = useState<RedactionHistoryState>(() => createHistoryState());
  const boxesByPage = history.present;
  const canUndo = history.past.length > 0;
  const canRedo = history.future.length > 0;

  const [enabledCategories, setEnabledCategories] = useState<Set<PiiCategory>>(
    () => new Set(DEFAULT_CATEGORIES),
  );
  const [customRules, setCustomRules] = useState<CustomRule[]>([]);

  const [leftTab, setLeftTab] = useState<'pages' | 'metadata' | 'batch'>(initialTab);
  const [redactionStyle, setRedactionStyle] = useState<RedactionStyle>({
    fillColor: '#000000',
    showStamp: false,
    stampText: 'REDACTED',
  });
  const [dpi, setDpi] = useState<150 | 250 | 300>(150);
  const [format, setFormat] = useState<CompressionFormat>('jpeg');

  const [isLoadingDoc, setIsLoadingDoc] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState<{ current: number; total: number } | null>(
    null,
  );

  const [verificationReport, setVerificationReport] = useState<VerificationReport | null>(null);
  const [isVerifyModalOpen, setIsVerifyModalOpen] = useState(false);
  const lastExportBytesRef = useRef<Uint8Array | null>(null);
  const pageTextCacheRef = useRef<Record<number, CachedPageText>>({});
  const activePdfDocRef = useRef<PDFDocumentProxy | null>(null);
  const queryBootHandledRef = useRef(false);

  useEffect(() => {
    activePdfDocRef.current = activePdfDoc;
  }, [activePdfDoc]);

  useEffect(() => {
    return () => {
      void activePdfDocRef.current?.destroy().catch(() => {});
    };
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const commitBoxesUpdate = useCallback(
    (updater: (prev: Record<number, RedactionBox[]>) => Record<number, RedactionBox[]>) => {
      setHistory((prev) => pushHistorySnapshot(prev, updater));
    },
    [],
  );

  const openDocumentFromBytes = useCallback(
    async (
      bytes: Uint8Array,
      fileName: string,
      categories: Set<PiiCategory>,
      rules: CustomRule[],
      appendToBatch = false,
    ) => {
      setIsLoadingDoc(true);
      setLoadError(null);
      try {
        const doc = await loadPdfDocument(bytes);
        const metadata = await extractMetadata(doc, bytes);
        const textCache = await scanAllPagesText(doc);
        const detectedBoxes = buildAutoBoxesFromCache(textCache, categories, rules);

        const itemId = `${fileName}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        const newItem: BatchFileItem = {
          id: itemId,
          fileName,
          bytes,
          pageCount: doc.numPages,
          metadata,
          boxesByPage: detectedBoxes,
          status: 'ready',
        };

        if (activePdfDocRef.current) {
          await activePdfDocRef.current.destroy().catch(() => {});
        }

        pageTextCacheRef.current = textCache;
        setActivePdfDoc(doc);
        setActiveFileName(fileName);
        setActiveMetadata(metadata);
        setHistory(createHistoryState(detectedBoxes));
        setActiveBatchId(itemId);
        setBatchQueue((prev) => (appendToBatch ? [...prev, newItem] : [newItem]));
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to parse PDF document';
        setLoadError(msg);
      } finally {
        setIsLoadingDoc(false);
      }
    },
    [],
  );

  const handleFilesSelected = async (files: File[], append = false) => {
    if (files.length === 0) return;
    setIsLoadingDoc(true);
    setLoadError(null);
    let firstDoc: PDFDocumentProxy | null = null;
    let firstTextCache: Record<number, CachedPageText> | null = null;
    try {
      const parsedItems: BatchFileItem[] = [];
      for (let i = 0; i < files.length; i += 1) {
        const file = files[i];
        const buf = await file.arrayBuffer();
        const bytes = new Uint8Array(buf);
        const doc = await loadPdfDocument(bytes);
        const metadata = await extractMetadata(doc, bytes);
        const textCache = await scanAllPagesText(doc);
        const detected = buildAutoBoxesFromCache(textCache, enabledCategories, customRules);
        parsedItems.push({
          id: `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          fileName: file.name,
          bytes,
          pageCount: doc.numPages,
          metadata,
          boxesByPage: detected,
          status: 'ready',
        });
        if (i === 0) {
          firstDoc = doc;
          firstTextCache = textCache;
        } else {
          await doc.destroy().catch(() => {});
        }
      }

      if (parsedItems.length > 0 && firstDoc && firstTextCache) {
        const target = parsedItems[0];
        if (activePdfDocRef.current) {
          await activePdfDocRef.current.destroy().catch(() => {});
        }
        pageTextCacheRef.current = firstTextCache;
        setActivePdfDoc(firstDoc);
        setActiveFileName(target.fileName);
        setActiveMetadata(target.metadata);
        setHistory(createHistoryState(target.boxesByPage));
        setActiveBatchId(target.id);
        setBatchQueue((prev) => (append ? [...prev, ...parsedItems] : parsedItems));
      }
    } catch (err) {
      if (firstDoc) {
        await firstDoc.destroy().catch(() => {});
      }
      const msg = err instanceof Error ? err.message : 'Failed to open PDF';
      setLoadError(msg);
    } finally {
      setIsLoadingDoc(false);
    }
  };

  const handleLoadSample = useCallback(async () => {
    const sampleBytes = await generateConfidentialSamplePdf();
    await openDocumentFromBytes(
      sampleBytes,
      'Confidential-HR-Infra-Sample.pdf',
      enabledCategories,
      customRules,
      false,
    );
  }, [customRules, enabledCategories, openDocumentFromBytes]);

  useEffect(() => {
    if (queryBootHandledRef.current || typeof window === 'undefined') return;
    queryBootHandledRef.current = true;
    const params = new URLSearchParams(window.location.search);
    if (params.get('tab') === 'metadata') {
      setLeftTab('metadata');
    }
    if (params.get('pricing') === '1') {
      setIsPricingOpen(true);
    }
    if (params.get('demo') === '1') {
      void handleLoadSample();
    }
  }, [handleLoadSample]);

  const handleSelectBatchFile = async (id: string) => {
    if (id === activeBatchId) return;
    const item = batchQueue.find((b) => b.id === id);
    if (!item) return;

    // Persist current edits back into batchQueue before switching
    setBatchQueue((prev) =>
      prev.map((b) => (b.id === activeBatchId ? { ...b, boxesByPage } : b)),
    );

    setIsLoadingDoc(true);
    try {
      const nextDoc = await loadPdfDocument(item.bytes);
      const textCache = await scanAllPagesText(nextDoc);
      if (activePdfDoc) {
        await activePdfDoc.destroy().catch(() => {});
      }
      pageTextCacheRef.current = textCache;
      setActivePdfDoc(nextDoc);
      setActiveFileName(item.fileName);
      setActiveMetadata(item.metadata);
      setHistory(createHistoryState(item.boxesByPage));
      setActiveBatchId(item.id);
    } finally {
      setIsLoadingDoc(false);
    }
  };

  const handleCloseDocument = async () => {
    if (activePdfDoc) {
      await activePdfDoc.destroy().catch(() => {});
    }
    pageTextCacheRef.current = {};
    setActivePdfDoc(null);
    setActiveFileName('');
    setActiveMetadata(null);
    setHistory(createHistoryState());
    setBatchQueue([]);
    setActiveBatchId('');
  };

  const rescanWithRules = (nextCats: Set<PiiCategory>, nextRules: CustomRule[]) => {
    const autoBoxes = buildAutoBoxesFromCache(pageTextCacheRef.current, nextCats, nextRules);
    commitBoxesUpdate((prev) => {
      const merged: Record<number, RedactionBox[]> = {};
      const pageCount = Math.max(
        Object.keys(prev).length,
        Object.keys(autoBoxes).length,
        activePdfDoc?.numPages ?? 0,
      );
      for (let i = 0; i < pageCount; i += 1) {
        const manualOnly = (prev[i] ?? []).filter((b) => b.category === 'manual');
        merged[i] = [...(autoBoxes[i] ?? []), ...manualOnly];
      }
      return merged;
    });
  };

  const handleToggleCategory = (cat: PiiCategory) => {
    const next = new Set(enabledCategories);
    if (next.has(cat)) {
      next.delete(cat);
    } else {
      next.add(cat);
    }
    setEnabledCategories(next);
    rescanWithRules(next, customRules);
  };

  const handleToggleAllCategories = (enable: boolean) => {
    const next = enable ? new Set<PiiCategory>(DEFAULT_CATEGORIES) : new Set<PiiCategory>();
    setEnabledCategories(next);
    rescanWithRules(next, customRules);
  };

  const handleAddCustomRule = (pattern: string, isRegex: boolean) => {
    const rule: CustomRule = {
      id: `rule-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      pattern,
      isRegex,
      enabled: true,
    };
    const nextRules = [...customRules, rule];
    const nextCats = new Set(enabledCategories);
    nextCats.add('custom');
    setCustomRules(nextRules);
    setEnabledCategories(nextCats);
    rescanWithRules(nextCats, nextRules);
  };

  const handleRemoveCustomRule = (id: string) => {
    const nextRules = customRules.filter((r) => r.id !== id);
    setCustomRules(nextRules);
    rescanWithRules(enabledCategories, nextRules);
  };

  const handleApplyPreset = (preset: 'hr' | 'legal' | 'devops') => {
    let nextCats: Set<PiiCategory>;
    let presetRules: CustomRule[] = [];
    if (preset === 'hr') {
      nextCats = new Set(['kr_rrn', 'kr_phone', 'us_ssn', 'email', 'intl_phone', 'custom']);
      presetRules = [
        { id: 'preset-hr-1', pattern: 'Salary|Compensation|Bonus', isRegex: true, enabled: true },
      ];
    } else if (preset === 'legal') {
      nextCats = new Set(['kr_rrn', 'kr_bizno', 'iban', 'credit_card', 'email', 'custom']);
      presetRules = [
        { id: 'preset-legal-1', pattern: 'CONFIDENTIAL|Settlement', isRegex: true, enabled: true },
      ];
    } else {
      nextCats = new Set(['api_key', 'ipv4', 'email', 'custom']);
      presetRules = [
        { id: 'preset-devops-1', pattern: 'Bastion|Password|Secret', isRegex: true, enabled: true },
      ];
    }
    setEnabledCategories(nextCats);
    setCustomRules(presetRules);
    rescanWithRules(nextCats, presetRules);
  };

  const handleToggleBox = (pageIndex: number, boxId: string) => {
    commitBoxesUpdate((prev) => ({
      ...prev,
      [pageIndex]: (prev[pageIndex] ?? []).map((b) =>
        b.id === boxId ? { ...b, enabled: !b.enabled } : b,
      ),
    }));
  };

  const handleDeleteBox = (pageIndex: number, boxId: string) => {
    commitBoxesUpdate((prev) => ({
      ...prev,
      [pageIndex]: (prev[pageIndex] ?? []).filter((b) => b.id !== boxId),
    }));
  };

  const handleAddManualBox = (
    pageIndex: number,
    rect: { x: number; y: number; w: number; h: number },
  ) => {
    const manualBox: RedactionBox = {
      id: `manual-p${pageIndex}-${Date.now()}`,
      pageIndex,
      x: rect.x,
      y: rect.y,
      w: rect.w,
      h: rect.h,
      category: 'manual',
      maskedPreview: 'manual area',
      enabled: true,
    };
    commitBoxesUpdate((prev) => ({
      ...prev,
      [pageIndex]: [...(prev[pageIndex] ?? []), manualBox],
    }));
  };

  const handleClearPageBoxes = (pageIndex: number) => {
    commitBoxesUpdate((prev) => ({
      ...prev,
      [pageIndex]: [],
    }));
  };

  const handleUndo = () => {
    setHistory((prev) => undoHistory(prev));
  };

  const handleRedo = () => {
    setHistory((prev) => redoHistory(prev));
  };

  const handleBurnAndExport = async () => {
    if (!activePdfDoc || isExporting) return;
    setIsExporting(true);
    setExportProgress({ current: 1, total: activePdfDoc.numPages });
    try {
      const maxPagesLimit = license.active
        ? MONETIZATION_CONFIG.proLimits.maxPages
        : MONETIZATION_CONFIG.freeLimits.maxPages;
      const effectiveDpi = license.active ? dpi : 150;

      const result = await burnAndRebuildPdf(
        activePdfDoc,
        boxesByPage,
        {
          dpi: effectiveDpi,
          format,
          style: redactionStyle,
          maxPagesLimit,
        },
        (current, total) => setExportProgress({ current, total }),
      );

      const report = await verifyRedactedPdf(result.bytes, {
        pagesProcessed: result.pagesProcessed,
        totalSourcePages: result.totalSourcePages,
        redactionsApplied: result.redactionsApplied,
      });

      lastExportBytesRef.current = result.bytes;
      setVerificationReport(report);
      setIsVerifyModalOpen(true);

      const cleanName = withPdfSuffix(activeFileName, '-redacted.pdf');
      triggerFileDownload(result.bytes, cleanName, 'application/pdf');
    } finally {
      setIsExporting(false);
      setExportProgress(null);
    }
  };

  const handleBurnBatchZip = async () => {
    if (!license.active) {
      setIsPricingOpen(true);
      return;
    }
    if (isExporting) return;

    const syncedQueue = batchQueue.map((item) =>
      item.id === activeBatchId ? { ...item, boxesByPage } : item,
    );
    setIsExporting(true);
    try {
      const zipEntries: Array<{ name: string; bytes: Uint8Array; reportJson: string }> = [];
      for (let i = 0; i < syncedQueue.length; i += 1) {
        const item = syncedQueue[i];
        setExportProgress({ current: i + 1, total: syncedQueue.length });
        const doc = await loadPdfDocument(item.bytes);
        try {
          const res = await burnAndRebuildPdf(doc, item.boxesByPage, {
            dpi,
            format,
            style: redactionStyle,
            maxPagesLimit: MONETIZATION_CONFIG.proLimits.maxPages,
          });
          const rep = await verifyRedactedPdf(res.bytes, {
            pagesProcessed: res.pagesProcessed,
            totalSourcePages: res.totalSourcePages,
            redactionsApplied: res.redactionsApplied,
          });
          zipEntries.push({
            name: item.fileName,
            bytes: res.bytes,
            reportJson: JSON.stringify(buildVerificationJsonPayload(rep), null, 2),
          });
        } finally {
          await doc.destroy().catch(() => {});
        }
      }
      const zipBytes = await buildBatchZip(zipEntries);
      triggerFileDownload(zipBytes, 'zeroleak-batch-redacted.zip', 'application/zip');
    } finally {
      setIsExporting(false);
      setExportProgress(null);
    }
  };

  const handleDownloadAuditPdf = async () => {
    if (!verificationReport || !activeMetadata) return;
    const certBytes = await buildAuditCertificatePdf(
      verificationReport,
      activeMetadata,
      activeFileName,
    );
    const certName = withPdfSuffix(activeFileName, '-compliance-certificate.pdf');
    triggerFileDownload(certBytes, certName, 'application/pdf');
  };

  const handleDownloadAuditJson = () => {
    if (!verificationReport) return;
    const payload = buildVerificationJsonPayload(verificationReport);
    const jsonBytes = new TextEncoder().encode(JSON.stringify(payload, null, 2));
    const jsonName = withPdfSuffix(activeFileName, '-audit-report.json');
    triggerFileDownload(jsonBytes, jsonName, 'application/json');
  };

  const handleRedownloadPdf = () => {
    if (!lastExportBytesRef.current) return;
    const cleanName = withPdfSuffix(activeFileName, '-redacted.pdf');
    triggerFileDownload(lastExportBytesRef.current, cleanName, 'application/pdf');
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Header
        t={t}
        locale={locale}
        onToggleLocale={() => setLocale((l) => (l === 'en' ? 'ko' : 'en'))}
        license={license}
        onOpenPricing={() => setIsPricingOpen(true)}
        hasDocument={Boolean(activePdfDoc)}
        onQuickExport={handleBurnAndExport}
        isExporting={isExporting}
        onOpenMetadataTab={() => setLeftTab('metadata')}
      />

      {activePdfDoc && activeMetadata ? (
        <RedactionWorkspace
          t={t}
          fileName={activeFileName}
          pdfDoc={activePdfDoc}
          metadata={activeMetadata}
          boxesByPage={boxesByPage}
          enabledCategories={enabledCategories}
          customRules={customRules}
          redactionStyle={redactionStyle}
          dpi={dpi}
          format={format}
          license={license}
          leftTab={leftTab}
          batchQueue={batchQueue}
          activeBatchId={activeBatchId}
          canUndo={canUndo}
          canRedo={canRedo}
          isExporting={isExporting}
          exportProgress={exportProgress}
          onChangeLeftTab={setLeftTab}
          onSelectBatchFile={handleSelectBatchFile}
          onAddMoreFiles={(files) => handleFilesSelected(files, true)}
          onCloseDocument={handleCloseDocument}
          onToggleCategory={handleToggleCategory}
          onToggleAllCategories={handleToggleAllCategories}
          onToggleBox={handleToggleBox}
          onDeleteBox={handleDeleteBox}
          onAddManualBox={handleAddManualBox}
          onClearPageBoxes={handleClearPageBoxes}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onAddCustomRule={handleAddCustomRule}
          onRemoveCustomRule={handleRemoveCustomRule}
          onApplyPreset={handleApplyPreset}
          onChangeStyle={setRedactionStyle}
          onChangeDpi={setDpi}
          onChangeFormat={setFormat}
          onBurnAndExport={handleBurnAndExport}
          onBurnBatchZip={handleBurnBatchZip}
          onOpenPricing={() => setIsPricingOpen(true)}
        />
      ) : (
        <>
          <LandingHero
            t={t}
            onFilesSelected={(files) => handleFilesSelected(files, false)}
            onLoadSample={handleLoadSample}
            isLoading={isLoadingDoc}
            errorMessage={loadError}
          />
          <AdSlot />
          <SeoContentSections t={t} onOpenPricing={() => setIsPricingOpen(true)} />
        </>
      )}

      <VerificationModal
        t={t}
        isOpen={isVerifyModalOpen}
        report={verificationReport}
        license={license}
        onClose={() => setIsVerifyModalOpen(false)}
        onRedownloadPdf={handleRedownloadPdf}
        onDownloadAuditPdf={handleDownloadAuditPdf}
        onDownloadAuditJson={handleDownloadAuditJson}
        onOpenPricing={() => setIsPricingOpen(true)}
      />

      <PricingModal
        t={t}
        isOpen={isPricingOpen}
        license={license}
        onClose={() => setIsPricingOpen(false)}
        onLicenseChange={setLicense}
      />
    </div>
  );
}

export default App;

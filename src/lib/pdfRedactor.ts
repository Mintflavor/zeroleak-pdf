import JSZip from 'jszip';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import type { PDFDocumentProxy } from 'pdfjs-dist/types/src/display/api';
import type {
  ExportOptions,
  PdfMetadataInfo,
  RedactionBox,
  RedactionStyle,
  VerificationReport,
} from '../types/redaction';

export interface BurnBuildResult {
  bytes: Uint8Array;
  pagesProcessed: number;
  totalSourcePages: number;
  redactionsApplied: number;
}

function canvasToBytes(canvas: HTMLCanvasElement, format: 'jpeg' | 'png'): Promise<Uint8Array> {
  const mime = format === 'png' ? 'image/png' : 'image/jpeg';
  const quality = format === 'jpeg' ? 0.92 : undefined;
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      async (blob) => {
        if (!blob) {
          reject(new Error('Failed to encode redacted canvas to image blob'));
          return;
        }
        const buf = await blob.arrayBuffer();
        resolve(new Uint8Array(buf));
      },
      mime,
      quality,
    );
  });
}

export function paintRedactionsOnContext(
  ctx: CanvasRenderingContext2D,
  canvasWidth: number,
  canvasHeight: number,
  boxes: RedactionBox[],
  style: RedactionStyle,
): number {
  let applied = 0;
  for (const box of boxes) {
    if (!box.enabled) continue;
    applied += 1;

    const rx = Math.floor(box.x * canvasWidth);
    const ry = Math.floor(box.y * canvasHeight);
    const rw = Math.max(4, Math.ceil(box.w * canvasWidth));
    const rh = Math.max(4, Math.ceil(box.h * canvasHeight));

    ctx.save();
    ctx.fillStyle = style.fillColor;
    ctx.fillRect(rx, ry, rw, rh);

    if (style.showStamp && style.stampText.trim() && rw >= 34 && rh >= 12) {
      ctx.beginPath();
      ctx.rect(rx, ry, rw, rh);
      ctx.clip();

      const fontSize = Math.max(8, Math.min(Math.floor(rh * 0.55), 18));
      ctx.font = `700 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`;
      ctx.fillStyle = style.fillColor === '#FFFFFF' ? '#0f172a' : '#f8fafc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(style.stampText.trim(), rx + rw / 2, ry + rh / 2);
    }
    ctx.restore();
  }
  return applied;
}

export async function burnAndRebuildPdf(
  pdfDoc: PDFDocumentProxy,
  boxesByPage: Record<number, RedactionBox[]>,
  options: ExportOptions,
  onProgress?: (currentPage: number, totalPages: number) => void,
): Promise<BurnBuildResult> {
  const totalSourcePages = pdfDoc.numPages;
  const pageLimit = Math.max(1, Math.min(totalSourcePages, options.maxPagesLimit));
  const outDoc = await PDFDocument.create();

  let redactionsApplied = 0;

  for (let i = 0; i < pageLimit; i += 1) {
    onProgress?.(i + 1, pageLimit);
    const page = await pdfDoc.getPage(i + 1);
    const ptViewport = page.getViewport({ scale: 1 });
    const renderScale = options.dpi / 72;
    const renderViewport = page.getViewport({ scale: renderScale });

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(renderViewport.width));
    canvas.height = Math.max(1, Math.round(renderViewport.height));

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize offscreen 2D canvas context');
    }

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({
      canvas,
      canvasContext: ctx,
      viewport: renderViewport,
    }).promise;

    const pageBoxes = boxesByPage[i] ?? [];
    redactionsApplied += paintRedactionsOnContext(
      ctx,
      canvas.width,
      canvas.height,
      pageBoxes,
      options.style,
    );

    const imgBytes = await canvasToBytes(canvas, options.format);
    canvas.width = 0;
    canvas.height = 0;

    const embedded =
      options.format === 'png'
        ? await outDoc.embedPng(imgBytes)
        : await outDoc.embedJpg(imgBytes);

    const newPage = outDoc.addPage([ptViewport.width, ptViewport.height]);
    newPage.drawImage(embedded, {
      x: 0,
      y: 0,
      width: ptViewport.width,
      height: ptViewport.height,
    });
  }

  // Scrub every standard metadata field
  outDoc.setTitle('');
  outDoc.setAuthor('');
  outDoc.setSubject('');
  outDoc.setKeywords([]);
  outDoc.setCreator('ZeroLeak PDF (Local)');
  outDoc.setProducer('ZeroLeak PDF - Pixel Burn');
  outDoc.setCreationDate(new Date(0));
  outDoc.setModificationDate(new Date(0));

  const bytes = await outDoc.save();
  return {
    bytes,
    pagesProcessed: pageLimit,
    totalSourcePages,
    redactionsApplied,
  };
}

async function computeSha256Hex(bytes: Uint8Array): Promise<string> {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const digest = await crypto.subtle.digest('SHA-256', copy.buffer);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function verifyRedactedPdf(
  outputBytes: Uint8Array,
  summary: Omit<BurnBuildResult, 'bytes'>,
): Promise<VerificationReport> {
  const { loadPdfDocument } = await import('./pdfEngine');
  const verifyDoc = await loadPdfDocument(outputBytes);
  try {
    let selectableTextChars = 0;
    let remainingAnnotations = 0;

    for (let p = 1; p <= verifyDoc.numPages; p += 1) {
      const page = await verifyDoc.getPage(p);
      const textContent = await page.getTextContent();
      for (const item of textContent.items) {
        if ('str' in item && item.str) {
          selectableTextChars += item.str.trim().length;
        }
      }
      const annotations = await page.getAnnotations({ intent: 'any' });
      remainingAnnotations += annotations.length;
    }

    const meta = await verifyDoc.getMetadata().catch(() => ({ info: {}, metadata: null }));
    const info = (meta.info ?? {}) as Record<string, unknown>;
    const hasResidualFields = Boolean(
      String(info.Title ?? '').trim() ||
        String(info.Author ?? '').trim() ||
        String(info.Subject ?? '').trim() ||
        String(info.Keywords ?? '').trim() ||
        meta.metadata,
    );

    const sha256Hex = await computeSha256Hex(outputBytes);

    return {
      selectableTextChars,
      remainingAnnotations,
      metadataScrubbed: !hasResidualFields,
      pagesProcessed: summary.pagesProcessed,
      totalSourcePages: summary.totalSourcePages,
      redactionsApplied: summary.redactionsApplied,
      outputBytesLength: outputBytes.byteLength,
      verifiedAtIso: new Date().toISOString(),
      sha256Hex,
    };
  } finally {
    await verifyDoc.destroy();
  }
}

function toAsciiSafe(input: string): string {
  return input.replace(/[^\x20-\x7E]/g, '?');
}

export async function buildAuditCertificatePdf(
  report: VerificationReport,
  originalMetadata: PdfMetadataInfo,
  fileName: string,
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const page = doc.addPage([595.28, 841.89]); // A4
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  const slate = rgb(0.06, 0.09, 0.16);
  const muted = rgb(0.35, 0.42, 0.52);
  const emerald = rgb(0.02, 0.59, 0.41);

  let y = 780;
  page.drawText('ZeroLeak PDF - Local Redaction Verification Report', {
    x: 48,
    y,
    size: 18,
    font: bold,
    color: slate,
  });

  y -= 22;
  page.drawText('Client-Side Pixel-Burn & Metadata Strip Technical Check', {
    x: 48,
    y,
    size: 10.5,
    font,
    color: emerald,
  });

  y -= 30;
  const rows: Array<[string, string]> = [
    ['Source File', toAsciiSafe(fileName)],
    ['Verified At (UTC)', report.verifiedAtIso],
    ['Pages Processed', `${report.pagesProcessed} of ${report.totalSourcePages}`],
    ['Redactions Applied', String(report.redactionsApplied)],
    ['Selectable Text Left', `${report.selectableTextChars} characters`],
    ['Remaining Annotations', String(report.remainingAnnotations)],
    ['Metadata Scrubbed', report.metadataScrubbed ? 'YES (Info + XMP wiped)' : 'CHECK'],
    ['Output Size', `${report.outputBytesLength.toLocaleString()} bytes`],
    ['Output SHA-256', report.sha256Hex],
    ['Original Title (Wiped)', toAsciiSafe(originalMetadata.title || '(none)')],
    ['Original Author (Wiped)', toAsciiSafe(originalMetadata.author || '(none)')],
    ['Original Creator (Wiped)', toAsciiSafe(originalMetadata.creator || '(none)')],
  ];

  for (const [label, value] of rows) {
    page.drawText(label, { x: 48, y, size: 10, font: bold, color: muted });
    page.drawText(value.slice(0, 68), { x: 205, y, size: 10, font, color: slate });
    y -= 24;
  }

  y -= 16;
  page.drawText(
    'Verification method: Re-parsed output binary locally via PDF.js after raster flattening.',
    { x: 48, y, size: 9, font, color: muted },
  );

  y -= 22;
  page.drawText(
    'DISCLAIMER: This file is an automated local technical check, not legal advice or third-party compliance certification.',
    { x: 48, y, size: 8.5, font, color: muted },
  );
  y -= 14;
  page.drawText(
    'Automated PII detection covers PDF text layers only (not scanned images or handwriting).',
    { x: 48, y, size: 8.5, font, color: muted },
  );
  y -= 14;
  page.drawText(
    'The user remains solely responsible for visually reviewing every exported page before distribution.',
    { x: 48, y, size: 8.5, font, color: muted },
  );

  doc.setTitle('ZeroLeak PDF Local Verification Report');
  doc.setCreator('ZeroLeak PDF');
  doc.setProducer('ZeroLeak PDF');
  return doc.save();
}

export const VERIFICATION_DISCLAIMER =
  'Automated local technical verification only; not legal advice or regulatory certification. User must visually review exported pages before distribution.';

export function buildVerificationJsonPayload(
  report: VerificationReport,
): VerificationReport & { disclaimer: string } {
  return {
    ...report,
    disclaimer: VERIFICATION_DISCLAIMER,
  };
}

export async function buildBatchZip(
  files: Array<{ name: string; bytes: Uint8Array; reportJson: string }>,
): Promise<Uint8Array> {
  const zip = new JSZip();
  for (const file of files) {
    const base = file.name.replace(/\.pdf$/i, '');
    zip.file(`${base}-redacted.pdf`, file.bytes);
    zip.file(`${base}-audit.json`, file.reportJson);
  }
  return zip.generateAsync({ type: 'uint8array' });
}

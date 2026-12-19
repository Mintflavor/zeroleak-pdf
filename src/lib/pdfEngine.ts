import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist/types/src/display/api';
import type { PdfMetadataInfo, RawTextItem } from '../types/redaction';
import { appPath } from './routes';

if (typeof window !== 'undefined') {
  pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
}

const activeRenderTasks = new WeakMap<HTMLCanvasElement, RenderTask>();

export async function loadPdfDocument(bytes: Uint8Array): Promise<PDFDocumentProxy> {
  const task = pdfjsLib.getDocument({
    data: bytes.slice(),
    cMapUrl: appPath('pdfjs/cmaps/'),
    cMapPacked: true,
    standardFontDataUrl: appPath('pdfjs/standard_fonts/'),
    wasmUrl: appPath('pdfjs/wasm/'),
    iccUrl: appPath('pdfjs/iccs/'),
  });
  return task.promise;
}

function readInfoField(info: Record<string, unknown>, key: string): string {
  const val = info[key];
  if (val === null || val === undefined) return '';
  if (Array.isArray(val)) return val.join(', ');
  return String(val).trim();
}

export async function extractMetadata(
  pdfDoc: PDFDocumentProxy,
  rawBytes: Uint8Array,
): Promise<PdfMetadataInfo> {
  const metaResult = await pdfDoc.getMetadata().catch(() => ({ info: {}, metadata: null }));
  const info = (metaResult.info ?? {}) as Record<string, unknown>;

  let annotationCount = 0;
  for (let p = 1; p <= pdfDoc.numPages; p += 1) {
    try {
      const page = await pdfDoc.getPage(p);
      const annotations = await page.getAnnotations({ intent: 'any' });
      annotationCount += annotations.length;
    } catch {
      // Ignore individual page annotation read errors
    }
  }

  return {
    title: readInfoField(info, 'Title'),
    author: readInfoField(info, 'Author'),
    subject: readInfoField(info, 'Subject'),
    keywords: readInfoField(info, 'Keywords'),
    creator: readInfoField(info, 'Creator'),
    producer: readInfoField(info, 'Producer'),
    creationDate: readInfoField(info, 'CreationDate'),
    modDate: readInfoField(info, 'ModDate'),
    hasXmpMetadata: Boolean(metaResult.metadata),
    annotationCount,
    pageCount: pdfDoc.numPages,
    fileSizeBytes: rawBytes.byteLength,
  };
}

export async function extractPageTextItems(
  pdfDoc: PDFDocumentProxy,
  pageIndex: number,
): Promise<{ items: RawTextItem[]; pageWidth: number; pageHeight: number }> {
  const page = await pdfDoc.getPage(pageIndex + 1);
  const viewport = page.getViewport({ scale: 1 });
  const textContent = await page.getTextContent();

  const items: RawTextItem[] = [];
  for (const rawItem of textContent.items) {
    if (!('str' in rawItem) || !rawItem.str) continue;
    const tx = pdfjsLib.Util.transform(viewport.transform, rawItem.transform);
    const fontHeight = Math.max(
      rawItem.height || 0,
      Math.hypot(tx[2], tx[3]),
      6,
    );
    const itemWidth = Math.max(rawItem.width || 0, 2);
    const topY = tx[5] - fontHeight * 0.85;
    items.push({
      str: rawItem.str,
      x: tx[4],
      y: topY,
      width: itemWidth,
      height: fontHeight * 1.15,
    });
  }

  return {
    items,
    pageWidth: viewport.width,
    pageHeight: viewport.height,
  };
}

export async function renderPageToCanvas(
  pdfDoc: PDFDocumentProxy,
  pageIndex: number,
  canvas: HTMLCanvasElement,
  scale: number,
): Promise<{ width: number; height: number }> {
  const existingTask = activeRenderTasks.get(canvas);
  if (existingTask) {
    existingTask.cancel();
  }

  const page = await pdfDoc.getPage(pageIndex + 1);
  const viewport = page.getViewport({ scale });
  const targetWidth = Math.max(1, Math.round(viewport.width));
  const targetHeight = Math.max(1, Math.round(viewport.height));

  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 2D canvas context');
  }
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, targetWidth, targetHeight);

  const renderTask = page.render({
    canvas,
    canvasContext: ctx,
    viewport,
  });
  activeRenderTasks.set(canvas, renderTask);

  try {
    await renderTask.promise;
  } catch (err) {
    if (err instanceof Error && err.name === 'RenderingCancelledException') {
      return { width: targetWidth, height: targetHeight };
    }
    throw err;
  } finally {
    if (activeRenderTasks.get(canvas) === renderTask) {
      activeRenderTasks.delete(canvas);
    }
  }

  return { width: targetWidth, height: targetHeight };
}

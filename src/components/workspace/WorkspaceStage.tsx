import { useRef, useState, type RefObject } from 'react';
import { Eraser, Eye, EyeOff, Redo2, Trash2, Undo2 } from 'lucide-react';
import type { TranslationBundle } from '../../i18n/translations';
import type { RedactionBox } from '../../types/redaction';

interface WorkspaceStageProps {
  t: TranslationBundle;
  fileName: string;
  numPages: number;
  activePageIndex: number;
  totalActiveBoxes: number;
  currentBoxes: RedactionBox[];
  zoomScale: number;
  previewBurned: boolean;
  selectedBoxId: string | null;
  canUndo: boolean;
  canRedo: boolean;
  stageCanvasRef: RefObject<HTMLCanvasElement | null>;
  previewCanvasRef: RefObject<HTMLCanvasElement | null>;
  onChangeZoomScale: (zoom: number) => void;
  onTogglePreviewBurned: () => void;
  onSelectBox: (boxId: string | null) => void;
  onToggleBox: (pageIndex: number, boxId: string) => void;
  onDeleteBox: (pageIndex: number, boxId: string) => void;
  onAddManualBox: (pageIndex: number, rect: { x: number; y: number; w: number; h: number }) => void;
  onClearPageBoxes: (pageIndex: number) => void;
  onUndo: () => void;
  onRedo: () => void;
}

export function WorkspaceStage({
  t,
  fileName,
  numPages,
  activePageIndex,
  totalActiveBoxes,
  currentBoxes,
  zoomScale,
  previewBurned,
  selectedBoxId,
  canUndo,
  canRedo,
  stageCanvasRef,
  previewCanvasRef,
  onChangeZoomScale,
  onTogglePreviewBurned,
  onSelectBox,
  onToggleBox,
  onDeleteBox,
  onAddManualBox,
  onClearPageBoxes,
  onUndo,
  onRedo,
}: WorkspaceStageProps) {
  const [drawStart, setDrawStart] = useState<{ x: number; y: number } | null>(null);
  const [draftRect, setDraftRect] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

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
    onSelectBox(null);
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

  return (
    <main className="flex flex-1 flex-col overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-2">
        <div className="flex items-center gap-2 text-xs">
          <span className="max-w-[180px] truncate font-bold text-slate-900">{fileName}</span>
          <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-slate-600">
            {activePageIndex + 1} / {numPages}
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
                onClick={() => onChangeZoomScale(z)}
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
            onClick={onTogglePreviewBurned}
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
                onSelectBox(null);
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
                      onSelectBox(box.id);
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
  );
}

import { useRef, useState } from 'react';
import { Upload, Sparkles, ShieldCheck, Lock, Cpu, WifiOff, AlertCircle } from 'lucide-react';
import type { TranslationBundle } from '../i18n/translations';

interface LandingHeroProps {
  t: TranslationBundle;
  onFilesSelected: (files: File[]) => void;
  onLoadSample: () => void;
  isLoading: boolean;
  errorMessage: string | null;
}

export function LandingHero({
  t,
  onFilesSelected,
  onLoadSample,
  isLoading,
  errorMessage,
}: LandingHeroProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const pdfs = Array.from(fileList).filter(
      (f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'),
    );
    if (pdfs.length > 0) {
      onFilesSelected(pdfs);
    }
  };

  const pillIcons = [Lock, ShieldCheck, Cpu, WifiOff];

  return (
    <section className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-900 px-4 py-14 text-white sm:px-6 lg:py-20">
      <div className="mx-auto max-w-5xl text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-semibold tracking-wide text-emerald-300">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>{t.hero.eyebrow}</span>
        </div>

        <h1 className="mt-5 break-keep text-3xl font-extrabold tracking-tight text-white sm:text-5xl sm:leading-tight">
          {t.hero.headline}{' '}
          <span className="bg-gradient-to-r from-emerald-300 to-teal-200 bg-clip-text text-transparent">
            {t.hero.headlineHighlight}
          </span>
        </h1>

        <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
          {t.hero.subheadline}
        </p>

        {/* Dropzone Card */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            handleFiles(e.dataTransfer.files);
          }}
          className={`mx-auto mt-9 max-w-2xl rounded-2xl border-2 border-dashed p-7 transition sm:p-10 ${
            isDragging
              ? 'border-emerald-400 bg-emerald-500/10'
              : 'border-slate-700 bg-slate-900/80 hover:border-slate-500'
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,application/pdf"
            multiple
            className="hidden"
            onChange={(e) => {
              handleFiles(e.target.files);
              e.target.value = '';
            }}
          />

          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30">
            <Upload className="h-7 w-7" />
          </div>

          <h2 className="mt-4 break-keep text-lg font-bold text-white">{t.hero.dropTitle}</h2>
          <p className="mt-1.5 text-xs text-slate-400 sm:text-sm">{t.hero.dropSubtitle}</p>

          <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <button
              type="button"
              disabled={isLoading}
              onClick={() => inputRef.current?.click()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:opacity-50 sm:w-auto"
            >
              <Upload className="h-4 w-4" />
              <span>{isLoading ? t.hero.loadingDoc : t.hero.selectFilesBtn}</span>
            </button>

            <button
              type="button"
              disabled={isLoading}
              onClick={onLoadSample}
              data-testid="load-sample-btn"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-600 bg-slate-800 px-5 py-3 text-sm font-semibold text-white transition hover:border-emerald-400/50 hover:bg-slate-700 disabled:opacity-50 sm:w-auto"
            >
              <Sparkles className="h-4 w-4 text-amber-300" />
              <span>{t.hero.sampleBtn}</span>
            </button>
          </div>

          <p className="mt-3 text-xs text-slate-400">{t.hero.sampleCaption}</p>

          {errorMessage && (
            <div className="mt-4 flex items-center justify-center gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs font-medium text-rose-200">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}
        </div>

        {/* 4 Trust Pills */}
        <div className="mx-auto mt-8 grid max-w-4xl grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {t.hero.trustPills.map((pill, idx) => {
            const Icon = pillIcons[idx] ?? ShieldCheck;
            return (
              <div
                key={pill}
                className="flex items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2.5 text-xs font-medium text-slate-200"
              >
                <Icon className="h-4 w-4 shrink-0 text-emerald-400" />
                <span>{pill}</span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useDocStore } from '../store/useDocStore';
import type { LokalDocument } from '../types/document';

interface PresentationViewProps {
  doc: LokalDocument;
}

export function PresentationView({ doc }: PresentationViewProps) {
  const updateSettings = useDocStore((s) => s.updateSettings);
  const [slideIdx, setSlideIdx] = useState(0);

  // Split document by explicit page breaks or H1 headings into clean reading slides
  const slides = useMemo(() => {
    const raw = doc.content || '<p></p>';
    const byBreak = raw.split(/<div[^>]*data-type="page-break"[^>]*>[\s\S]*?<\/div>/i);
    const cleaned = byBreak
      .map((s) => s.trim())
      .filter((s) => s && s !== '<p></p>');
    return cleaned.length > 0 ? cleaned : [raw];
  }, [doc.content]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        setSlideIdx((i) => Math.min(slides.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        setSlideIdx((i) => Math.max(0, i - 1));
      } else if (e.key === 'Escape') {
        updateSettings({ presentationMode: false });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [slides.length, updateSettings]);

  const currentHtml = slides[Math.min(slideIdx, slides.length - 1)] || '<p></p>';

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-slate-900 text-slate-100 flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-label="Mode Baca dan Presentasi"
    >
      <header className="h-12 px-5 border-b border-slate-800 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-sm font-semibold truncate">{doc.title}</span>
          <span className="text-xs text-slate-400 tabular-nums shrink-0">
            Bagian {slideIdx + 1} dari {slides.length}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={slideIdx <= 0}
            onClick={() => setSlideIdx((i) => Math.max(0, i - 1))}
            aria-label="Halaman sebelumnya"
            className="p-1.5 rounded hover:bg-slate-800 disabled:opacity-35 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={slideIdx >= slides.length - 1}
            onClick={() => setSlideIdx((i) => Math.min(slides.length - 1, i + 1))}
            aria-label="Halaman berikutnya"
            className="p-1.5 rounded hover:bg-slate-800 disabled:opacity-35 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => updateSettings({ presentationMode: false })}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-xs font-medium cursor-pointer ml-2"
          >
            <X className="w-3.5 h-3.5" />
            <span>Tutup (Esc)</span>
          </button>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto py-10 px-4 sm:px-10 flex justify-center items-start">
        <article
          className="w-full max-w-3xl bg-white text-slate-900 rounded-md shadow-2xl p-10 sm:p-14 lokaldoc-editor min-h-[70vh]"
          dangerouslySetInnerHTML={{ __html: currentHtml }}
        />
      </main>
    </div>
  );
}

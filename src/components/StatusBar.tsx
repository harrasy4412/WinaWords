import { Maximize2, Minimize2, ZoomIn, ZoomOut } from 'lucide-react';
import { getUILabels } from '../lib/i18n';
import { useDocStore } from '../store/useDocStore';

interface StatusBarProps {
  pageCount: number;
  currentPage: number;
  wordCount: number;
  charCount: number;
}

export function StatusBar({
  pageCount,
  currentPage,
  wordCount,
  charCount,
}: StatusBarProps) {
  const settings = useDocStore((s) => s.settings);
  const updateSettings = useDocStore((s) => s.updateSettings);
  const setStatsModalOpen = useDocStore((s) => s.setStatsModalOpen);
  const labels = getUILabels(settings.language);

  return (
    <footer className="no-print h-7 bg-slate-100 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 px-3 flex items-center justify-between gap-4 text-[11px] text-slate-600 dark:text-slate-400 select-none shrink-0">
      {/* Left: Document statistics */}
      <div className="flex items-center gap-2.5 min-w-0 overflow-hidden">
        <span className="tabular-nums whitespace-nowrap">
          {labels.statusBar.pageOf(currentPage, pageCount)}
        </span>
        <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
        <button
          type="button"
          onClick={() => setStatsModalOpen(true)}
          title="Buka Statistik Lanjutan"
          className="tabular-nums whitespace-nowrap hover:text-blue-700 dark:hover:text-blue-400 cursor-pointer"
        >
          {labels.statusBar.words(wordCount)}
        </button>
        <span aria-hidden="true" className="hidden sm:inline text-slate-300 dark:text-slate-700">·</span>
        <span className="hidden sm:inline tabular-nums whitespace-nowrap">
          {labels.statusBar.chars(charCount)}
        </span>
        <span aria-hidden="true" className="hidden md:inline text-slate-300 dark:text-slate-700">·</span>
        <span className="hidden md:inline whitespace-nowrap">{labels.statusBar.languageName}</span>
      </div>

      {/* Right: Focus Mode + Zoom slider */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => updateSettings({ focusMode: !settings.focusMode })}
          title={settings.focusMode ? labels.exitFocusMode : labels.focusMode}
          className="flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
        >
          {settings.focusMode ? (
            <Minimize2 className="w-3 h-3" aria-hidden="true" />
          ) : (
            <Maximize2 className="w-3 h-3" aria-hidden="true" />
          )}
          <span className="hidden sm:inline">{labels.statusBar.focus}</span>
        </button>

        <div className="flex items-center gap-1.5 pl-2 border-l border-slate-300 dark:border-slate-700">
          <button
            type="button"
            onClick={() => updateSettings({ zoom: settings.zoom - 10 })}
            disabled={settings.zoom <= 50}
            title="Perkecil"
            aria-label="Perkecil zoom"
            className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>

          <input
            type="range"
            min={50}
            max={200}
            step={5}
            value={settings.zoom}
            onChange={(e) => updateSettings({ zoom: Number(e.target.value) })}
            aria-label="Penggeser zoom"
            className="w-20 sm:w-28 accent-blue-700 dark:accent-blue-500 h-1 cursor-pointer"
          />

          <button
            type="button"
            onClick={() => updateSettings({ zoom: settings.zoom + 10 })}
            disabled={settings.zoom >= 200}
            title="Perbesar"
            aria-label="Perbesar zoom"
            className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => updateSettings({ zoom: 100 })}
            title="Atur ulang ke 100%"
            className="w-10 text-right tabular-nums font-medium hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
          >
            {settings.zoom}%
          </button>
        </div>
      </div>
    </footer>
  );
}

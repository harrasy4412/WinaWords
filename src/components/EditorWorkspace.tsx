import { useEffect, useRef, useState } from 'react';
import { EditorContent, type Editor } from '@tiptap/react';
import { Minimize2 } from 'lucide-react';
import { useDocStore } from '../store/useDocStore';
import {
  MARGIN_PRESETS,
  PAPER_DIMENSIONS,
  type LokalDocument,
} from '../types/document';
import { Ruler } from './Ruler';

interface EditorWorkspaceProps {
  editor: Editor | null;
  activeDoc: LokalDocument;
  pageCount: number;
  onPageCountChange: (count: number) => void;
  onCurrentPageChange: (page: number) => void;
  onOpenContextMenu: (x: number, y: number) => void;
}

const MM_TO_PX = 96 / 25.4;

export function EditorWorkspace({
  editor,
  activeDoc,
  pageCount,
  onPageCountChange,
  onCurrentPageChange,
  onOpenContextMenu,
}: EditorWorkspaceProps) {
  const settings = useDocStore((s) => s.settings);
  const updateSettings = useDocStore((s) => s.updateSettings);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const paperRef = useRef<HTMLDivElement | null>(null);
  const [measuredHeight, setMeasuredHeight] = useState(0);

  const dims = PAPER_DIMENSIONS[activeDoc.pageSetup.size];
  const margins = MARGIN_PRESETS[activeDoc.pageSetup.margins];
  const isLandscape = activeDoc.pageSetup.orientation === 'landscape';

  const paperWidthMm = isLandscape ? dims.heightMm : dims.widthMm;
  const paperHeightMm = isLandscape ? dims.widthMm : dims.heightMm;

  const paperWidthPx = Math.round(paperWidthMm * MM_TO_PX);
  const paperHeightPx = Math.round(paperHeightMm * MM_TO_PX);

  const scale = settings.zoom / 100;

  // Measure content height to estimate page count and draw subtle page-break guides
  useEffect(() => {
    const el = paperRef.current;
    if (!el) return;

    const updateMetrics = () => {
      const h = el.scrollHeight;
      setMeasuredHeight(h);
      const manualBreaks = el.querySelectorAll('[data-type="page-break"]').length;
      const estimatedByHeight = Math.max(1, Math.ceil(h / paperHeightPx));
      const total = Math.max(estimatedByHeight, manualBreaks + 1);
      onPageCountChange(total);
    };

    updateMetrics();
    const observer = new ResizeObserver(updateMetrics);
    observer.observe(el);
    return () => observer.disconnect();
  }, [paperHeightPx, activeDoc.content, onPageCountChange]);

  const handleScroll = () => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const scaledPageHeight = paperHeightPx * scale;
    const current = Math.min(
      pageCount,
      Math.max(1, Math.floor((container.scrollTop + scaledPageHeight * 0.35) / scaledPageHeight) + 1),
    );
    onCurrentPageChange(current);
  };

  const pageGuides = Array.from({ length: Math.max(0, pageCount - 1) }, (_, idx) => (idx + 1) * paperHeightPx);

  return (
    <div className="flex-1 flex flex-col min-h-0 relative bg-slate-200/90 dark:bg-slate-950">
      {settings.showRuler && !settings.focusMode && (
        <Ruler pageSetup={activeDoc.pageSetup} zoom={settings.zoom} />
      )}

      {settings.focusMode && (
        <button
          type="button"
          onClick={() => updateSettings({ focusMode: false })}
          className="no-print fixed top-4 right-5 z-40 flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-white/95 dark:bg-slate-900/95 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-700 shadow-md hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
        >
          <Minimize2 className="w-3.5 h-3.5" />
          <span>Keluar Mode Fokus (Esc)</span>
        </button>
      )}

      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="print-only-container flex-1 overflow-auto py-6 px-4 sm:px-8 flex justify-center items-start"
      >
        {/* Outer layout box sized to scaled dimensions so scrollbars match zoom cleanly */}
        <div
          style={{
            width: `${paperWidthPx * scale}px`,
            minHeight: `${Math.max(paperHeightPx, measuredHeight) * scale}px`,
          }}
          className="shrink-0 relative"
        >
          {/* Actual Paper Sheet */}
          <div
            ref={paperRef}
            onContextMenu={(e) => {
              e.preventDefault();
              onOpenContextMenu(e.clientX, e.clientY);
            }}
            className="print-paper-sheet bg-white text-slate-900 shadow-[0_2px_18px_rgba(15,23,42,0.13)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.55)] border border-slate-300/70 dark:border-slate-800 relative origin-top-left flex flex-col"
            style={{
              width: `${paperWidthPx}px`,
              minHeight: `${paperHeightPx}px`,
              transform: `scale(${scale})`,
              paddingTop: `${margins.topMm}mm`,
              paddingRight: `${margins.rightMm}mm`,
              paddingBottom: `${margins.bottomMm}mm`,
              paddingLeft: `${margins.leftMm}mm`,
            }}
          >
            {/* Optional Header */}
            {activeDoc.headerFooter.enabled && activeDoc.headerFooter.headerText && (
              <div
                className="text-[10pt] text-slate-500 pb-3 mb-3 border-b border-slate-200 flex justify-between items-center select-none"
                aria-label="Header dokumen"
              >
                <span>{activeDoc.headerFooter.headerText}</span>
              </div>
            )}

            {/* Main ProseMirror Editor */}
            <div className="flex-1">
              <EditorContent editor={editor} />
            </div>

            {/* Optional Footer */}
            {activeDoc.headerFooter.enabled &&
              (activeDoc.headerFooter.footerText || activeDoc.headerFooter.showPageNumbers) && (
                <div
                  className="text-[10pt] text-slate-500 pt-3 mt-4 border-t border-slate-200 flex justify-between items-center select-none tabular-nums"
                  aria-label="Footer dokumen"
                >
                  <span>{activeDoc.headerFooter.footerText}</span>
                  {activeDoc.headerFooter.showPageNumbers && (
                    <span>Halaman 1 dari {pageCount}</span>
                  )}
                </div>
              )}

            {/* Visual Page Boundary Guides (non-printing) */}
            {pageGuides.map((topPx, idx) => (
              <div
                key={topPx}
                style={{ top: `${topPx}px` }}
                className="page-guide-overlay no-print pointer-events-none absolute left-0 right-0 flex items-center"
              >
                <div className="w-full border-t border-dashed border-slate-300" />
                <span className="absolute right-2 -top-2.5 bg-slate-100 text-slate-500 text-[9px] font-medium px-1.5 py-0.5 rounded border border-slate-200 tabular-nums">
                  Halaman {idx + 2}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

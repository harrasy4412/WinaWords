import { useState } from 'react';
import type { Editor } from '@tiptap/react';
import { useDocStore } from '../store/useDocStore';
import {
  PAPER_DIMENSIONS,
  resolvePageMargins,
  type PageSetup,
} from '../types/document';

interface RulerProps {
  docId: string;
  editor: Editor | null;
  pageSetup: PageSetup;
  zoom: number;
}

const MM_TO_PX = 96 / 25.4;

export function Ruler({ docId, editor, pageSetup, zoom }: RulerProps) {
  const updateCustomMargins = useDocStore((s) => s.updateCustomMargins);
  const [dragLabel, setDragLabel] = useState<string | null>(null);

  const dims = PAPER_DIMENSIONS[pageSetup.size];
  const margins = resolvePageMargins(pageSetup);
  const widthMm = pageSetup.orientation === 'landscape' ? dims.heightMm : dims.widthMm;

  const scale = zoom / 100;
  const totalWidthPx = widthMm * MM_TO_PX * scale;
  const leftMarginPx = margins.leftMm * MM_TO_PX * scale;
  const rightMarginPx = margins.rightMm * MM_TO_PX * scale;

  const activeNodeAttrs =
    editor?.getAttributes('paragraph') || editor?.getAttributes('heading') || {};
  const firstLineIndentPx = Number(activeNodeAttrs.firstLineIndent || 0);
  const hangingIndentPx = Number(activeNodeAttrs.hangingIndent || 0);

  const totalCm = Math.floor(widthMm / 10);
  const cmTicks = Array.from({ length: totalCm + 1 }, (_, cm) => cm);

  const startDragMargin = (side: 'left' | 'right', e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const origMm = side === 'left' ? margins.leftMm : margins.rightMm;

    const onMove = (ev: MouseEvent) => {
      const dxPx = (ev.clientX - startX) / scale;
      const dxMm = dxPx / MM_TO_PX;
      const nextMm =
        side === 'left'
          ? Math.max(8, Math.min(75, Math.round((origMm + dxMm) * 10) / 10))
          : Math.max(8, Math.min(75, Math.round((origMm - dxMm) * 10) / 10));
      setDragLabel(
        `${side === 'left' ? 'Margin Kiri' : 'Margin Kanan'}: ${(nextMm / 10).toFixed(1)} cm`,
      );
      void updateCustomMargins(
        docId,
        side === 'left' ? { leftMm: nextMm } : { rightMm: nextMm },
      );
    };

    const onUp = () => {
      setDragLabel(null);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const startDragIndent = (kind: 'first' | 'hanging', e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!editor) return;
    const startX = e.clientX;
    const origPx = kind === 'first' ? firstLineIndentPx : hangingIndentPx;

    const onMove = (ev: MouseEvent) => {
      const dx = (ev.clientX - startX) / scale;
      const nextPx = Math.max(0, Math.min(180, Math.round(origPx + dx)));
      const cm = ((nextPx / MM_TO_PX) / 10).toFixed(1);
      setDragLabel(
        `${kind === 'first' ? 'Indent Baris Pertama' : 'Indent Gantung'}: ${cm} cm`,
      );
      if (kind === 'first') {
        editor.chain().focus().setFirstLineIndent(nextPx).run();
      } else {
        editor.chain().focus().setHangingIndent(nextPx).run();
      }
    };

    const onUp = () => {
      setDragLabel(null);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  return (
    <div className="no-print h-7 bg-slate-100 dark:bg-slate-900 border-b border-slate-300 dark:border-slate-800 flex justify-center items-center overflow-hidden select-none shrink-0 relative">
      {dragLabel && (
        <div className="fixed top-28 left-1/2 -translate-x-1/2 z-50 px-2.5 py-1 rounded bg-slate-900 text-white text-[11px] font-medium tabular-nums shadow">
          {dragLabel}
        </div>
      )}

      <div
        className="relative h-full bg-white dark:bg-slate-800 border-x border-slate-300 dark:border-slate-700"
        style={{ width: `${totalWidthPx}px` }}
      >
        {/* Left margin shading */}
        <div
          className="absolute left-0 top-0 bottom-0 bg-slate-200/80 dark:bg-slate-900/80 border-r border-slate-300 dark:border-slate-700"
          style={{ width: `${leftMarginPx}px` }}
        />
        {/* Right margin shading */}
        <div
          className="absolute right-0 top-0 bottom-0 bg-slate-200/80 dark:bg-slate-900/80 border-l border-slate-300 dark:border-slate-700"
          style={{ width: `${rightMarginPx}px` }}
        />

        {/* Centimeter ticks */}
        {cmTicks.map((cm) => {
          const leftPx = cm * 10 * MM_TO_PX * scale;
          if (leftPx > totalWidthPx - 4) return null;
          return (
            <div
              key={cm}
              className="absolute bottom-0 flex flex-col items-start pointer-events-none"
              style={{ left: `${leftPx}px` }}
            >
              {cm > 0 && (
                <span className="text-[9px] font-mono tabular-nums text-slate-500 dark:text-slate-400 -translate-x-1/2 leading-none mb-0.5">
                  {cm}
                </span>
              )}
              <div className="w-px h-2 bg-slate-400 dark:bg-slate-500" />
            </div>
          );
        })}

        {/* Half-centimeter ticks */}
        {cmTicks.slice(0, -1).map((cm) => {
          const halfPx = (cm * 10 + 5) * MM_TO_PX * scale;
          return (
            <div
              key={`half-${cm}`}
              className="absolute bottom-0 w-px h-1 bg-slate-300 dark:bg-slate-600 pointer-events-none"
              style={{ left: `${halfPx}px` }}
            />
          );
        })}

        {/* Interactive Handle: Left Margin */}
        <div
          onMouseDown={(e) => startDragMargin('left', e)}
          title="Seret untuk mengubah margin kiri"
          style={{ left: `${leftMarginPx - 4}px` }}
          className="absolute top-0 bottom-0 w-2 cursor-ew-resize hover:bg-blue-500/30 z-10"
        />

        {/* Interactive Handle: Right Margin */}
        <div
          onMouseDown={(e) => startDragMargin('right', e)}
          title="Seret untuk mengubah margin kanan"
          style={{ right: `${rightMarginPx - 4}px` }}
          className="absolute top-0 bottom-0 w-2 cursor-ew-resize flex flex-col items-center justify-end pb-0.5 hover:bg-blue-500/30 z-10"
        >
          <div className="w-2.5 h-2.5 bg-blue-600 rounded-t-xs border border-white shadow-xs" />
        </div>

        {/* Interactive Handle: First-Line Indent (Top Triangle) */}
        <div
          onMouseDown={(e) => startDragIndent('first', e)}
          title="Seret untuk mengatur indentasi baris pertama"
          style={{ left: `${leftMarginPx + firstLineIndentPx * scale - 5}px` }}
          className="absolute top-0.5 w-2.5 h-2.5 cursor-ew-resize z-20 flex items-center justify-center"
        >
          <div className="w-0 h-0 border-l-[5px] border-l-transparent border-r-[5px] border-r-transparent border-t-[7px] border-t-blue-700 dark:border-t-blue-400" />
        </div>

        {/* Interactive Handle: Hanging Indent (Bottom Triangle) */}
        <div
          onMouseDown={(e) => startDragIndent('hanging', e)}
          title="Seret untuk mengatur indentasi gantung (hanging indent)"
          style={{ left: `${leftMarginPx + hangingIndentPx * scale - 5}px` }}
          className="absolute bottom-0.5 w-2.5 h-2.5 cursor-ew-resize z-20 flex items-center justify-center"
        >
          <div className="w-0 h-0 border-l-[5px] border-l-transparent border-r-[5px] border-r-transparent border-b-[7px] border-b-emerald-700 dark:border-b-emerald-400" />
        </div>
      </div>
    </div>
  );
}

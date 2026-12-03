import {
  MARGIN_PRESETS,
  PAPER_DIMENSIONS,
  type PageSetup,
} from '../types/document';

interface RulerProps {
  pageSetup: PageSetup;
  zoom: number;
}

const MM_TO_PX = 96 / 25.4;

export function Ruler({ pageSetup, zoom }: RulerProps) {
  const dims = PAPER_DIMENSIONS[pageSetup.size];
  const margins = MARGIN_PRESETS[pageSetup.margins];
  const widthMm = pageSetup.orientation === 'landscape' ? dims.heightMm : dims.widthMm;

  const scale = zoom / 100;
  const totalWidthPx = widthMm * MM_TO_PX * scale;
  const leftMarginPx = margins.leftMm * MM_TO_PX * scale;
  const rightMarginPx = margins.rightMm * MM_TO_PX * scale;

  const totalCm = Math.floor(widthMm / 10);
  const cmTicks = Array.from({ length: totalCm + 1 }, (_, cm) => cm);

  return (
    <div
      className="no-print h-6 bg-slate-100 dark:bg-slate-900 border-b border-slate-300 dark:border-slate-800 flex justify-center overflow-hidden select-none shrink-0"
      aria-hidden="true"
    >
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
              className="absolute bottom-0 flex flex-col items-start"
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
              className="absolute bottom-0 w-px h-1 bg-slate-300 dark:bg-slate-600"
              style={{ left: `${halfPx}px` }}
            />
          );
        })}
      </div>
    </div>
  );
}

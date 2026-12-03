import { useEffect, useRef } from 'react';
import { NodeViewWrapper, type NodeViewProps } from '@tiptap/react';
import Chart from 'chart.js/auto';
import { BarChart3, Pencil, Trash2 } from 'lucide-react';
import { useDocStore } from '../../store/useDocStore';

export interface ChartDataset {
  label: string;
  data: number[];
  color: string;
}

const PIE_PALETTE = [
  '#1d4ed8',
  '#059669',
  '#d97706',
  '#dc2626',
  '#7c3aed',
  '#0891b2',
  '#db2777',
];

export function ChartNodeView({
  node,
  getPos,
  updateAttributes,
  deleteNode,
  selected,
}: NodeViewProps) {
  const setChartModalOpen = useDocStore((s) => s.setChartModalOpen);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartInstanceRef = useRef<Chart | null>(null);

  const chartType = (node.attrs.chartType as 'bar' | 'line' | 'pie') || 'bar';
  const title = (node.attrs.title as string) || 'Grafik Data';
  const labels = (node.attrs.labels as string[]) || ['Q1', 'Q2', 'Q3', 'Q4'];
  const datasets = (node.attrs.datasets as ChartDataset[]) || [
    { label: 'Realisasi', data: [40, 65, 58, 82], color: '#1d4ed8' },
  ];
  const width = (node.attrs.width as number) || 520;
  const height = (node.attrs.height as number) || 280;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (chartInstanceRef.current) {
      chartInstanceRef.current.destroy();
    }

    chartInstanceRef.current = new Chart(canvas, {
      type: chartType,
      data: {
        labels,
        datasets: datasets.map((ds) => ({
          label: ds.label,
          data: ds.data,
          backgroundColor:
            chartType === 'pie'
              ? labels.map((_, i) => PIE_PALETTE[i % PIE_PALETTE.length])
              : chartType === 'line'
                ? `${ds.color}25`
                : ds.color,
          borderColor: chartType === 'pie' ? '#ffffff' : ds.color,
          borderWidth: 2,
          tension: 0.3,
          fill: chartType === 'line',
        })),
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              boxWidth: 12,
              font: { size: 11 },
            },
          },
          title: {
            display: Boolean(title),
            text: title,
            font: { size: 13, weight: 'bold' },
          },
        },
      },
    });

    return () => {
      chartInstanceRef.current?.destroy();
      chartInstanceRef.current = null;
    };
  }, [chartType, title, labels, datasets]);

  const startResize = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const startY = e.clientY;
    const origW = width;
    const origH = height;

    const onMove = (ev: MouseEvent) => {
      updateAttributes({
        width: Math.max(260, Math.min(680, Math.round(origW + (ev.clientX - startX)))),
        height: Math.max(180, Math.min(480, Math.round(origH + (ev.clientY - startY)))),
      });
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  return (
    <NodeViewWrapper
      as="div"
      className={`relative mx-auto my-4 p-3 rounded-md border bg-white select-none ${
        selected ? 'border-blue-600 ring-2 ring-blue-500/25' : 'border-slate-200'
      }`}
      style={{ width: `${width}px`, maxWidth: '100%' }}
      contentEditable={false}
    >
      {selected && (
        <div className="no-print absolute -top-9 right-0 z-30 flex items-center gap-1 px-2 py-1 rounded bg-slate-900 text-white text-xs shadow-lg">
          <button
            type="button"
            onClick={() => {
              const pos = typeof getPos === 'function' ? getPos() : null;
              if (typeof pos === 'number') setChartModalOpen(true, pos);
            }}
            className="flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-slate-700 cursor-pointer"
          >
            <Pencil className="w-3 h-3" />
            <span>Sunting Data</span>
          </button>
          <button
            type="button"
            onClick={deleteNode}
            title="Hapus Grafik"
            className="p-1 rounded hover:bg-red-600 text-red-300 hover:text-white cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className="flex items-center gap-1.5 text-[10px] text-slate-400 mb-1 no-print">
        <BarChart3 className="w-3 h-3" />
        <span>Grafik Lokal</span>
      </div>

      <div style={{ height: `${height}px` }} className="w-full relative">
        <canvas ref={canvasRef} />
      </div>

      {selected && (
        <div
          onMouseDown={startResize}
          title="Seret untuk mengubah ukuran grafik"
          className="no-print absolute -right-1.5 -bottom-1.5 w-3.5 h-3.5 bg-blue-600 border-2 border-white rounded-xs cursor-nwse-resize shadow"
        />
      )}
    </NodeViewWrapper>
  );
}

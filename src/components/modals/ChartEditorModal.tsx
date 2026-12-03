import { useEffect, useState } from 'react';
import type { Editor } from '@tiptap/react';
import { BarChart3, Plus, Table2, Trash2, X } from 'lucide-react';
import type { ChartDataset } from '../nodes/ChartNodeView';
import { useDocStore } from '../../store/useDocStore';

interface ChartEditorModalProps {
  editor: Editor | null;
}

const DEFAULT_COLORS = ['#1d4ed8', '#059669', '#d97706', '#dc2626', '#7c3aed'];

export function ChartEditorModal({ editor }: ChartEditorModalProps) {
  const isOpen = useDocStore((s) => s.isChartModalOpen);
  const editingPos = useDocStore((s) => s.editingChartPos);
  const setOpen = useDocStore((s) => s.setChartModalOpen);
  const showToast = useDocStore((s) => s.showToast);

  const [chartType, setChartType] = useState<'bar' | 'line' | 'pie'>('bar');
  const [title, setTitle] = useState('Ringkasan Data');
  const [labels, setLabels] = useState<string[]>(['Triwulan 1', 'Triwulan 2', 'Triwulan 3', 'Triwulan 4']);
  const [datasets, setDatasets] = useState<ChartDataset[]>([
    { label: 'Target', data: [70, 75, 80, 85], color: '#1d4ed8' },
    { label: 'Realisasi', data: [65, 78, 84, 92], color: '#059669' },
  ]);

  useEffect(() => {
    if (!isOpen || !editor) return;
    if (typeof editingPos === 'number') {
      const node = editor.state.doc.nodeAt(editingPos);
      if (node && node.type.name === 'chartBlock') {
        setChartType((node.attrs.chartType as 'bar' | 'line' | 'pie') || 'bar');
        setTitle((node.attrs.title as string) || '');
        setLabels((node.attrs.labels as string[]) || []);
        setDatasets((node.attrs.datasets as ChartDataset[]) || []);
      }
    }
  }, [isOpen, editingPos, editor]);

  if (!isOpen) return null;

  const importFromDocumentTable = () => {
    if (!editor) return;
    let foundTable: string[][] | null = null;
    editor.state.doc.descendants((node) => {
      if (foundTable) return false;
      if (node.type.name === 'table') {
        const rows: string[][] = [];
        node.forEach((row) => {
          const cells: string[] = [];
          row.forEach((cell) => {
            cells.push(cell.textContent.trim());
          });
          rows.push(cells);
        });
        if (rows.length >= 2 && rows[0].length >= 2) {
          foundTable = rows;
          return false;
        }
      }
      return true;
    });

    if (!foundTable) {
      showToast('error', 'Tidak ditemukan tabel berisi minimal 2 baris & 2 kolom di dokumen.');
      return;
    }

    const rows = foundTable as string[][];
    const header = rows[0];
    const bodyRows = rows.slice(1);
    const extractedLabels = bodyRows.map((r, i) => r[0] || `Item ${i + 1}`);
    const extractedDatasets: ChartDataset[] = [];

    for (let col = 1; col < header.length; col++) {
      const numericData = bodyRows.map((r) => {
        const cleaned = (r[col] || '').replace(/[^\d.,-]/g, '').replace(',', '.');
        const num = parseFloat(cleaned);
        return Number.isNaN(num) ? 0 : num;
      });
      if (numericData.some((n) => n !== 0)) {
        extractedDatasets.push({
          label: header[col] || `Seri ${col}`,
          data: numericData,
          color: DEFAULT_COLORS[(col - 1) % DEFAULT_COLORS.length],
        });
      }
    }

    if (extractedDatasets.length === 0) {
      showToast('error', 'Kolom nilai numerik pada tabel tidak ditemukan.');
      return;
    }

    setLabels(extractedLabels);
    setDatasets(extractedDatasets);
    showToast('success', 'Data berhasil diambil dari tabel pertama di dokumen.');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editor) return;
    if (typeof editingPos === 'number') {
      const node = editor.state.doc.nodeAt(editingPos);
      if (node && node.type.name === 'chartBlock') {
        const tr = editor.state.tr.setNodeMarkup(editingPos, undefined, {
          ...node.attrs,
          chartType,
          title,
          labels,
          datasets,
        });
        editor.view.dispatch(tr);
        setOpen(false);
        return;
      }
    }
    editor.chain().focus().insertChart({ chartType, title, labels, datasets }).run();
    setOpen(false);
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Pembuat Grafik"
    >
      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow-2xl w-full max-w-2xl p-5 text-slate-900 dark:text-slate-100 space-y-4 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <BarChart3 className="w-4 h-4 text-blue-700 dark:text-blue-400" />
            <span>Editor Grafik Data (Chart.js Lokal)</span>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium mb-1">Jenis Grafik</label>
            <select
              value={chartType}
              onChange={(e) => setChartType(e.target.value as 'bar' | 'line' | 'pie')}
              className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="bar">Batang (Bar)</option>
              <option value="line">Garis (Line)</option>
              <option value="pie">Lingkaran (Pie)</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium mb-1">Judul Grafik</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={importFromDocumentTable}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded border border-blue-300 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-xs font-medium hover:bg-blue-100 cursor-pointer"
          >
            <Table2 className="w-3.5 h-3.5" />
            <span>Ambil Data dari Tabel di Dokumen</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setLabels((prev) => [...prev, `Label ${prev.length + 1}`]);
                setDatasets((prev) =>
                  prev.map((ds) => ({ ...ds, data: [...ds.data, 50] })),
                );
              }}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 text-xs cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              <span>Baris</span>
            </button>
            <button
              type="button"
              onClick={() =>
                setDatasets((prev) => [
                  ...prev,
                  {
                    label: `Seri ${prev.length + 1}`,
                    data: labels.map(() => 50),
                    color: DEFAULT_COLORS[prev.length % DEFAULT_COLORS.length],
                  },
                ])
              }
              className="flex items-center gap-1 px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 text-xs cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              <span>Seri</span>
            </button>
          </div>
        </div>

        {/* Editable Data Grid */}
        <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded">
          <table className="w-full text-xs">
            <thead className="bg-slate-100 dark:bg-slate-800">
              <tr>
                <th className="p-2 text-left font-medium">Label</th>
                {datasets.map((ds, dsIdx) => (
                  <th key={dsIdx} className="p-2 text-left">
                    <div className="flex items-center gap-1">
                      <input
                        type="color"
                        value={ds.color}
                        onChange={(e) =>
                          setDatasets((prev) =>
                            prev.map((item, i) =>
                              i === dsIdx ? { ...item, color: e.target.value } : item,
                            ),
                          )
                        }
                        className="w-4 h-4 p-0 border-0 rounded cursor-pointer shrink-0"
                      />
                      <input
                        type="text"
                        value={ds.label}
                        onChange={(e) =>
                          setDatasets((prev) =>
                            prev.map((item, i) =>
                              i === dsIdx ? { ...item, label: e.target.value } : item,
                            ),
                          )
                        }
                        className="w-24 px-1.5 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-medium"
                      />
                      {datasets.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setDatasets((prev) => prev.filter((_, i) => i !== dsIdx))
                          }
                          className="text-red-500 hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </th>
                ))}
                <th className="w-8" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {labels.map((lbl, rowIdx) => (
                <tr key={rowIdx}>
                  <td className="p-1.5">
                    <input
                      type="text"
                      value={lbl}
                      onChange={(e) =>
                        setLabels((prev) =>
                          prev.map((v, i) => (i === rowIdx ? e.target.value : v)),
                        )
                      }
                      className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </td>
                  {datasets.map((ds, dsIdx) => (
                    <td key={dsIdx} className="p-1.5">
                      <input
                        type="number"
                        value={ds.data[rowIdx] ?? 0}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setDatasets((prev) =>
                            prev.map((item, i) =>
                              i === dsIdx
                                ? {
                                    ...item,
                                    data: item.data.map((d, j) => (j === rowIdx ? val : d)),
                                  }
                                : item,
                            ),
                          );
                        }}
                        className="w-24 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                      />
                    </td>
                  ))}
                  <td className="p-1.5 text-center">
                    {labels.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          setLabels((prev) => prev.filter((_, i) => i !== rowIdx));
                          setDatasets((prev) =>
                            prev.map((ds) => ({
                              ...ds,
                              data: ds.data.filter((_, i) => i !== rowIdx),
                            })),
                          );
                        }}
                        className="text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="px-3 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            className="px-4 py-1.5 text-xs font-medium rounded bg-[#1e40af] text-white hover:bg-blue-800 cursor-pointer"
          >
            {typeof editingPos === 'number' ? 'Perbarui Grafik' : 'Sisipkan Grafik'}
          </button>
        </div>
      </form>
    </div>
  );
}

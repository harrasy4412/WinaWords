import { useState } from 'react';
import { Palette, RotateCcw, X } from 'lucide-react';
import { useDocStore } from '../../store/useDocStore';
import {
  FONT_FAMILIES,
  FONT_SIZES,
  LINE_HEIGHTS,
  type CustomStyleId,
} from '../../types/document';

const STYLE_KEYS: CustomStyleId[] = [
  'normal',
  'title',
  'subtitle',
  'heading1',
  'heading2',
  'heading3',
  'quote',
  'code',
];

export function StyleEditorModal() {
  const isOpen = useDocStore((s) => s.isStyleModalOpen);
  const setOpen = useDocStore((s) => s.setStyleModalOpen);
  const customStyles = useDocStore((s) => s.customStyles);
  const updateCustomStyle = useDocStore((s) => s.updateCustomStyle);
  const resetCustomStyles = useDocStore((s) => s.resetCustomStyles);
  const showToast = useDocStore((s) => s.showToast);

  const [selectedId, setSelectedId] = useState<CustomStyleId>('heading1');

  if (!isOpen) return null;

  const activeStyle = customStyles[selectedId];

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Kustomisasi Galeri Gaya"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow-2xl w-full max-w-xl p-5 text-slate-900 dark:text-slate-100 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Palette className="w-4 h-4 text-blue-700 dark:text-blue-400" />
            <span>Ubah &amp; Simpan Gaya Dokumen</span>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Style Selector List */}
          <div className="border border-slate-200 dark:border-slate-800 rounded p-1.5 space-y-1">
            {STYLE_KEYS.map((key) => {
              const s = customStyles[key];
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedId(key)}
                  className={`w-full text-left px-2.5 py-1.5 rounded text-xs cursor-pointer transition-colors ${
                    selectedId === key
                      ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/60 dark:text-blue-200 font-semibold'
                      : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {s.label}
                </button>
              );
            })}
          </div>

          {/* Style Properties */}
          <div className="sm:col-span-2 space-y-3">
            <div>
              <label className="block text-xs font-medium mb-1">Jenis Huruf</label>
              <select
                value={activeStyle.fontFamily}
                onChange={(e) =>
                  updateCustomStyle(selectedId, { fontFamily: e.target.value })
                }
                className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                {FONT_FAMILIES.map((f) => (
                  <option key={f.label} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Ukuran</label>
                <select
                  value={activeStyle.fontSize}
                  onChange={(e) =>
                    updateCustomStyle(selectedId, { fontSize: e.target.value })
                  }
                  className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  {FONT_SIZES.map((sz) => (
                    <option key={sz} value={sz}>
                      {sz}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Spasi Baris</label>
                <select
                  value={activeStyle.lineHeight}
                  onChange={(e) =>
                    updateCustomStyle(selectedId, { lineHeight: e.target.value })
                  }
                  className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  {LINE_HEIGHTS.map((lh) => (
                    <option key={lh.value} value={lh.value}>
                      {lh.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-4 pt-1">
              <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                <span>Warna:</span>
                <input
                  type="color"
                  value={activeStyle.color}
                  onChange={(e) =>
                    updateCustomStyle(selectedId, { color: e.target.value })
                  }
                  className="w-6 h-6 p-0 border-0 rounded cursor-pointer"
                />
              </label>

              <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={activeStyle.bold}
                  onChange={(e) =>
                    updateCustomStyle(selectedId, { bold: e.target.checked })
                  }
                  className="accent-blue-700"
                />
                <span>Tebal</span>
              </label>

              <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={activeStyle.italic}
                  onChange={(e) =>
                    updateCustomStyle(selectedId, { italic: e.target.checked })
                  }
                  className="accent-blue-700"
                />
                <span>Miring</span>
              </label>
            </div>

            {/* Preview */}
            <div className="p-3 rounded border border-slate-200 dark:border-slate-800 bg-white text-slate-900">
              <div
                style={{
                  fontFamily: activeStyle.fontFamily,
                  fontSize: activeStyle.fontSize,
                  color: activeStyle.color,
                  fontWeight: activeStyle.bold ? 700 : 400,
                  fontStyle: activeStyle.italic ? 'italic' : 'normal',
                  lineHeight: activeStyle.lineHeight,
                }}
              >
                Pratinjau Gaya: {activeStyle.label}
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => {
              resetCustomStyles();
              showToast('info', 'Semua gaya dikembalikan ke bawaan.');
            }}
            className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Atur Ulang Bawaan</span>
          </button>
          <button
            type="button"
            onClick={() => {
              showToast('success', 'Pengaturan gaya kustom disimpan secara lokal.');
              setOpen(false);
            }}
            className="px-4 py-1.5 text-xs font-medium rounded bg-[#1e40af] text-white hover:bg-blue-800 cursor-pointer"
          >
            Selesai
          </button>
        </div>
      </div>
    </div>
  );
}

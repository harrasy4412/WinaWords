import { useRef, useState } from 'react';
import type { Editor } from '@tiptap/react';
import { Download, FileSpreadsheet, Mail, Plus, Printer, Upload, X } from 'lucide-react';
import {
  applyMailMergeTemplate,
  exportMailMergeZip,
  parseMailMergeFile,
  printCombinedMailMergePdf,
  type MailMergeData,
} from '../../lib/mailMerge';
import { useDocStore } from '../../store/useDocStore';

interface MailMergeModalProps {
  editor: Editor | null;
}

export function MailMergeModal({ editor }: MailMergeModalProps) {
  const isOpen = useDocStore((s) => s.isMailMergeOpen);
  const setOpen = useDocStore((s) => s.setMailMergeOpen);
  const activeDocId = useDocStore((s) => s.activeDocId);
  const documents = useDocStore((s) => s.documents);
  const showToast = useDocStore((s) => s.showToast);

  const [data, setData] = useState<MailMergeData | null>(null);
  const [nameColumn, setNameColumn] = useState<string>('');
  const [previewIdx, setPreviewIdx] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const activeDoc = documents.find((d) => d.id === activeDocId) ?? null;

  if (!isOpen || !activeDoc) return null;

  const handleFileUpload = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setBusy(true);
    try {
      const parsed = await parseMailMergeFile(file);
      setData(parsed);
      setNameColumn(parsed.columns[0] || '');
      setPreviewIdx(0);
      showToast(
        'success',
        `Berhasil memuat ${parsed.rows.length} baris dari "${parsed.fileName}".`,
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal membaca berkas CSV/Excel.';
      setError(msg);
    } finally {
      setBusy(false);
    }
  };

  const insertPlaceholder = (col: string) => {
    if (!editor) return;
    editor.chain().focus().insertContent(`{{${col}}}`).run();
    showToast('info', `Placeholder {{${col}}} disisipkan ke posisi kursor.`);
  };

  const handleGenerateZip = async () => {
    if (!data) return;
    setBusy(true);
    try {
      const count = await exportMailMergeZip(activeDoc, data, nameColumn);
      showToast('success', `${count} dokumen .docx berhasil dibuat dan diunduh sebagai ZIP.`);
    } catch {
      showToast('error', 'Gagal membuat arsip ZIP Mail Merge.');
    } finally {
      setBusy(false);
    }
  };

  const previewHtml =
    data && data.rows[previewIdx]
      ? applyMailMergeTemplate(activeDoc.content, data.rows[previewIdx])
      : null;

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Mail Merge CSV dan Excel"
    >
      <div className="w-full max-w-3xl max-h-[88vh] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow-2xl flex flex-col overflow-hidden text-slate-900 dark:text-slate-100">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Mail className="w-4 h-4 text-blue-700 dark:text-blue-400" />
            <h2 className="text-sm font-semibold">Mail Merge (Dokumen Massal Offline)</h2>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Tutup Mail Merge"
            className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Step 1: Upload CSV/Excel */}
          <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold flex items-center gap-1.5">
                <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                <span>1. Sumber Data (CSV atau Excel .xlsx)</span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {data
                  ? `Berkas aktif: ${data.fileName} (${data.rows.length} baris, ${data.columns.length} kolom)`
                  : 'Unggah tabel penerima atau data massal untuk digabungkan ke dokumen aktif.'}
              </p>
            </div>
            <div>
              <input
                ref={fileRef}
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={(e) => {
                  void handleFileUpload(e.target.files?.[0]);
                  e.target.value = '';
                }}
                className="hidden"
              />
              <button
                type="button"
                disabled={busy}
                onClick={() => fileRef.current?.click()}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium bg-[#1e40af] text-white hover:bg-blue-800 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{data ? 'Ganti Sumber Data' : 'Pilih CSV / Excel'}</span>
              </button>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          {/* Step 2: Insert placeholders */}
          {data && (
            <>
              <div className="space-y-2">
                <div className="text-xs font-semibold">
                  2. Sisipkan Kolom Placeholder ke Dokumen
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Klik kolom di bawah untuk menyisipkan token seperti{' '}
                  <code className="font-mono">{`{{${data.columns[0] || 'nama'}}}`}</code> ke
                  posisi kursor di editor.
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {data.columns.map((col) => (
                    <button
                      key={col}
                      type="button"
                      onClick={() => insertPlaceholder(col)}
                      className="flex items-center gap-1 px-2.5 py-1 rounded border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/50 text-blue-800 dark:text-blue-200 text-xs font-mono hover:bg-blue-100 dark:hover:bg-blue-900 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>{`{{${col}}}`}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Step 3: Preview & Filename suffix */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold">
                    3. Pratinjau Hasil Penggabungan (Baris {previewIdx + 1} dari{' '}
                    {data.rows.length})
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="text-[11px] text-slate-500">
                      Nama berkas berdasarkan kolom:
                    </label>
                    <select
                      value={nameColumn}
                      onChange={(e) => setNameColumn(e.target.value)}
                      className="h-7 px-2 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      {data.columns.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={previewIdx <= 0}
                      onClick={() => setPreviewIdx((i) => Math.max(0, i - 1))}
                      className="px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 disabled:opacity-40 cursor-pointer"
                    >
                      Sebelumnya
                    </button>
                    <button
                      type="button"
                      disabled={previewIdx >= data.rows.length - 1}
                      onClick={() =>
                        setPreviewIdx((i) => Math.min(data.rows.length - 1, i + 1))
                      }
                      className="px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 disabled:opacity-40 cursor-pointer"
                    >
                      Berikutnya
                    </button>
                  </div>
                </div>

                {previewHtml && (
                  <div
                    className="p-4 rounded border border-slate-200 dark:border-slate-800 bg-white text-slate-900 max-h-56 overflow-y-auto text-xs leading-relaxed"
                    // Previewing user's own local document template + row fields escaped in mailMerge.ts
                    dangerouslySetInnerHTML={{ __html: previewHtml }}
                  />
                )}
              </div>
            </>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50 dark:bg-slate-950">
          <span className="text-[11px] text-slate-500">
            Semua penggabungan diproses 100% lokal di perangkat Anda.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!data || busy}
              onClick={() => data && printCombinedMailMergePdf(activeDoc, data)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak / PDF Gabungan</span>
            </button>
            <button
              type="button"
              disabled={!data || busy}
              onClick={() => void handleGenerateZip()}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-[#1e40af] text-white text-xs font-medium hover:bg-blue-800 disabled:opacity-40 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{busy ? 'Membuat ZIP...' : 'Ekspor ZIP (.docx)'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

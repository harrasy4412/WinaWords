import { useRef, useState } from 'react';
import { ArchiveRestore, Download, Plus, RotateCcw, Settings, Trash2, X } from 'lucide-react';
import { exportBackupZip, importBackupZip } from '../../lib/backup';
import { useDocStore } from '../../store/useDocStore';
import { FONT_FAMILIES, type RulerUnit, type UILanguage } from '../../types/document';

export function SettingsModal() {
  const isOpen = useDocStore((s) => s.isSettingsOpen);
  const setOpen = useDocStore((s) => s.setSettingsOpen);
  const settings = useDocStore((s) => s.settings);
  const updateSettings = useDocStore((s) => s.updateSettings);
  const autocorrectEntries = useDocStore((s) => s.autocorrectEntries);
  const setAutocorrectEntries = useDocStore((s) => s.setAutocorrectEntries);
  const resetAutocorrectEntries = useDocStore((s) => s.resetAutocorrectEntries);
  const documents = useDocStore((s) => s.documents);
  const customTemplates = useDocStore((s) => s.customTemplates);
  const restoreFromBackupData = useDocStore((s) => s.restoreFromBackupData);
  const storageQuota = useDocStore((s) => s.storageQuota);
  const showToast = useDocStore((s) => s.showToast);

  const [newShortcut, setNewShortcut] = useState('');
  const [newExpansion, setNewExpansion] = useState('');
  const [backingUp, setBackingUp] = useState(false);
  const restoreRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const handleAddAutocorrect = (e: React.FormEvent) => {
    e.preventDefault();
    const s = newShortcut.trim();
    const ex = newExpansion.trim();
    if (!s || !ex) return;
    const filtered = autocorrectEntries.filter((item) => item.shortcut !== s);
    setAutocorrectEntries([{ shortcut: s, expansion: ex }, ...filtered]);
    setNewShortcut('');
    setNewExpansion('');
  };

  const handleExportBackup = async () => {
    setBackingUp(true);
    try {
      await exportBackupZip(documents, customTemplates);
      showToast('success', 'Seluruh dokumen dan templat dicadangkan ke file .zip.');
    } catch {
      showToast('error', 'Gagal membuat berkas cadangan ZIP.');
    } finally {
      setBackingUp(false);
    }
  };

  const handleRestoreBackup = async (file: File | undefined) => {
    if (!file) return;
    setBackingUp(true);
    try {
      const data = await importBackupZip(file);
      const res = await restoreFromBackupData(data.documents, data.customTemplates);
      showToast(
        'success',
        `Dipulihkan ${res.importedDocs} dokumen dan ${res.importedTemplates} templat.`,
      );
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Gagal memulihkan berkas cadangan ZIP.',
      );
    } finally {
      setBackingUp(false);
    }
  };

  const formatMb = (bytes: number) => `${(bytes / (1024 * 1024)).toFixed(2)} MB`;

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Pengaturan LokalDoc"
    >
      <div className="w-full max-w-2xl max-h-[88vh] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow-2xl flex flex-col overflow-hidden text-slate-900 dark:text-slate-100">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Settings className="w-4 h-4 text-blue-700 dark:text-blue-400" />
            <h2 className="text-sm font-semibold">Pengaturan Aplikasi &amp; Cadangan Lokal</h2>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Tutup Pengaturan"
            className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-6 text-xs">
          {/* General Preferences */}
          <section className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Preferensi Umum
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="block font-medium">Bahasa Antarmuka</span>
                <select
                  value={settings.language}
                  onChange={(e) => updateSettings({ language: e.target.value as UILanguage })}
                  className="w-full h-8 px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="id">Bahasa Indonesia</option>
                  <option value="en">English</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="block font-medium">Tema Tampilan</span>
                <select
                  value={settings.theme}
                  onChange={(e) =>
                    updateSettings({ theme: e.target.value === 'dark' ? 'dark' : 'light' })
                  }
                  className="w-full h-8 px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="light">Terang (Light)</option>
                  <option value="dark">Gelap (Dark)</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="block font-medium">Font Default Dokumen</span>
                <select
                  value={settings.defaultFont}
                  onChange={(e) => updateSettings({ defaultFont: e.target.value })}
                  className="w-full h-8 px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  {FONT_FAMILIES.map((f) => (
                    <option key={f.label} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </label>

              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1">
                  <span className="block font-medium">Interval Autosave</span>
                  <select
                    value={settings.autosaveIntervalSec}
                    onChange={(e) =>
                      updateSettings({ autosaveIntervalSec: Number(e.target.value) })
                    }
                    className="w-full h-8 px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                  >
                    <option value={1}>1 detik</option>
                    <option value={2}>2 detik</option>
                    <option value={5}>5 detik</option>
                    <option value={10}>10 detik</option>
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="block font-medium">Satuan Penggaris</span>
                  <select
                    value={settings.rulerUnit}
                    onChange={(e) =>
                      updateSettings({ rulerUnit: e.target.value as RulerUnit })
                    }
                    className="w-full h-8 px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="cm">Sentimeter (cm)</option>
                    <option value="in">Inci (in)</option>
                  </select>
                </label>
              </div>
            </div>
          </section>

          {/* Typing Assistance & Autocorrect */}
          <section className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Pengetikan Otomatis &amp; Autotext
            </h3>

            <div className="flex flex-wrap gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.autocorrectEnabled}
                  onChange={(e) =>
                    updateSettings({ autocorrectEnabled: e.target.checked })
                  }
                  className="accent-blue-700"
                />
                <span>Koreksi &amp; Ekspansi Singkatan Otomatis</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.smartQuotesEnabled}
                  onChange={(e) =>
                    updateSettings({ smartQuotesEnabled: e.target.checked })
                  }
                  className="accent-blue-700"
                />
                <span>Kutipan Pintar (“ ” / ‘ ’)</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.typewriterMode}
                  onChange={(e) => updateSettings({ typewriterMode: e.target.checked })}
                  className="accent-blue-700"
                />
                <span>Gulir Mesin Tik di Mode Fokus</span>
              </label>
            </div>

            <form onSubmit={handleAddAutocorrect} className="flex gap-2">
              <input
                type="text"
                value={newShortcut}
                onChange={(e) => setNewShortcut(e.target.value)}
                placeholder="Singkatan (mis. tks)"
                className="w-36 px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                type="text"
                value={newExpansion}
                onChange={(e) => setNewExpansion(e.target.value)}
                placeholder="Hasil ekspansi (mis. Terima kasih)"
                className="flex-1 px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <button
                type="submit"
                className="flex items-center gap-1 px-3 py-1.5 rounded bg-[#1e40af] text-white font-medium hover:bg-blue-800 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah</span>
              </button>
              <button
                type="button"
                onClick={resetAutocorrectEntries}
                title="Kembalikan daftar bawaan"
                className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </form>

            <div className="max-h-36 overflow-y-auto rounded border border-slate-200 dark:border-slate-800 divide-y divide-slate-200 dark:divide-slate-800">
              {autocorrectEntries.map((item) => (
                <div
                  key={item.shortcut}
                  className="px-3 py-1.5 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <code className="font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-blue-700 dark:text-blue-300">
                      {item.shortcut}
                    </code>
                    <span className="text-slate-400">→</span>
                    <span className="truncate">{item.expansion}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setAutocorrectEntries(
                        autocorrectEntries.filter((x) => x.shortcut !== item.shortcut),
                      )
                    }
                    aria-label={`Hapus ${item.shortcut}`}
                    className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* ZIP Backup & Restore + Storage Quota */}
          <section className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Cadangan ZIP &amp; Penyimpanan Lokal
            </h3>

            {storageQuota.quotaBytes > 0 && (
              <div className="p-3 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] tabular-nums">
                  <span>
                    Terpakai: <strong>{formatMb(storageQuota.usageBytes)}</strong> dari{' '}
                    {formatMb(storageQuota.quotaBytes)}
                  </span>
                  <span
                    className={
                      storageQuota.nearLimit
                        ? 'text-red-600 font-semibold'
                        : 'text-slate-500'
                    }
                  >
                    {storageQuota.percentUsed}%
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full ${
                      storageQuota.nearLimit ? 'bg-red-600' : 'bg-blue-600'
                    }`}
                    style={{ width: `${Math.min(100, storageQuota.percentUsed)}%` }}
                  />
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={backingUp}
                onClick={() => void handleExportBackup()}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded bg-[#1e40af] text-white font-medium hover:bg-blue-800 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Ekspor Semua Dokumen (.zip)</span>
              </button>

              <input
                ref={restoreRef}
                type="file"
                accept=".zip"
                onChange={(e) => {
                  void handleRestoreBackup(e.target.files?.[0]);
                  e.target.value = '';
                }}
                className="hidden"
              />
              <button
                type="button"
                disabled={backingUp}
                onClick={() => restoreRef.current?.click()}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium cursor-pointer"
              >
                <ArchiveRestore className="w-3.5 h-3.5" />
                <span>Pulihkan dari Cadangan (.zip)</span>
              </button>
            </div>
          </section>
        </div>

        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex justify-end bg-slate-50 dark:bg-slate-950">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="px-4 py-1.5 text-xs font-medium rounded bg-[#1e40af] text-white hover:bg-blue-800 cursor-pointer"
          >
            Selesai
          </button>
        </div>
      </div>
    </div>
  );
}

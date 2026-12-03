import { useEffect, useMemo, useState } from 'react';
import type { Editor } from '@tiptap/react';
import {
  BarChart3,
  Bold,
  BookOpen,
  Command,
  Download,
  FilePlus,
  FolderOpen,
  HardDriveDownload,
  Italic,
  ListTree,
  Mail,
  Maximize2,
  Moon,
  Printer,
  Save,
  Search,
  Settings,
  Sigma,
  Sparkles,
  Sun,
  Table,
  Underline,
  X,
} from 'lucide-react';
import { exportToDocx, exportToPdf } from '../../lib/exporters';
import { openDocxFromDisk, saveDocxToDisk } from '../../lib/fileSystem';
import { useDocStore } from '../../store/useDocStore';

interface CommandPaletteModalProps {
  editor: Editor | null;
}

interface PaletteCommand {
  id: string;
  label: string;
  category: string;
  shortcut?: string;
  icon: React.ComponentType<{ className?: string }>;
  run: () => void;
}

export function CommandPaletteModal({ editor }: CommandPaletteModalProps) {
  const isOpen = useDocStore((s) => s.isCommandPaletteOpen);
  const setOpen = useDocStore((s) => s.setCommandPaletteOpen);
  const activeDocId = useDocStore((s) => s.activeDocId);
  const documents = useDocStore((s) => s.documents);
  const settings = useDocStore((s) => s.settings);
  const updateSettings = useDocStore((s) => s.updateSettings);
  const createDocument = useDocStore((s) => s.createDocument);
  const saveDocumentNow = useDocStore((s) => s.saveDocumentNow);
  const setFindReplaceOpen = useDocStore((s) => s.setFindReplaceOpen);
  const setFileMenuOpen = useDocStore((s) => s.setFileMenuOpen);
  const setMathModalOpen = useDocStore((s) => s.setMathModalOpen);
  const setSymbolModalOpen = useDocStore((s) => s.setSymbolModalOpen);
  const setChartModalOpen = useDocStore((s) => s.setChartModalOpen);
  const setMailMergeOpen = useDocStore((s) => s.setMailMergeOpen);
  const setSettingsOpen = useDocStore((s) => s.setSettingsOpen);
  const setStatsModalOpen = useDocStore((s) => s.setStatsModalOpen);
  const showToast = useDocStore((s) => s.showToast);

  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  const activeDoc = documents.find((d) => d.id === activeDocId) ?? null;

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
    }
  }, [isOpen]);

  const commands = useMemo<PaletteCommand[]>(() => {
    const closeAnd = (fn: () => void) => () => {
      setOpen(false);
      fn();
    };
    const list: PaletteCommand[] = [
      {
        id: 'new-doc',
        label: 'Buat Dokumen Baru',
        category: 'File',
        icon: FilePlus,
        run: closeAnd(() => void createDocument('kosong')),
      },
      {
        id: 'file-menu',
        label: 'Buka Menu File & Templat',
        category: 'File',
        icon: FolderOpen,
        run: closeAnd(() => setFileMenuOpen(true)),
      },
      {
        id: 'save-local',
        label: 'Simpan Dokumen Sekarang',
        category: 'File',
        shortcut: 'Ctrl+S',
        icon: Save,
        run: closeAnd(() => {
          if (activeDocId) {
            void saveDocumentNow(activeDocId).then(() =>
              showToast('success', 'Dokumen tersimpan ke penyimpanan lokal.'),
            );
          }
        }),
      },
      {
        id: 'open-disk-docx',
        label: 'Buka Berkas .docx dari Disk Komputer',
        category: 'File',
        icon: FolderOpen,
        run: closeAnd(() => {
          void openDocxFromDisk()
            .then(async (res) => {
              if (res) {
                await createDocument('kosong', res.title, res.content);
                showToast('success', `Berhasil membuka "${res.title}.docx".`);
              }
            })
            .catch(() => showToast('error', 'Gagal membaca berkas .docx.'));
        }),
      },
      {
        id: 'save-disk-docx',
        label: 'Simpan .docx Langsung ke Disk Komputer',
        category: 'File',
        icon: HardDriveDownload,
        run: closeAnd(() => {
          if (!activeDoc) return;
          void saveDocxToDisk(activeDoc)
            .then((res) => {
              if (res.saved) {
                showToast('success', `Disimpan ke "${res.filename}".`);
              }
            })
            .catch(() => showToast('error', 'Gagal menyimpan berkas .docx ke disk.'));
        }),
      },
      {
        id: 'export-docx',
        label: 'Ekspor ke Microsoft Word (.docx)',
        category: 'Ekspor',
        icon: Download,
        run: closeAnd(() => {
          if (activeDoc) void exportToDocx(activeDoc);
        }),
      },
      {
        id: 'print-pdf',
        label: 'Cetak / Ekspor ke PDF',
        category: 'Ekspor',
        shortcut: 'Ctrl+P',
        icon: Printer,
        run: closeAnd(() => {
          if (activeDoc) exportToPdf(activeDoc);
        }),
      },
      {
        id: 'find-replace',
        label: 'Cari & Ganti Teks',
        category: 'Tinjau',
        shortcut: 'Ctrl+F',
        icon: Search,
        run: closeAnd(() => setFindReplaceOpen(true)),
      },
      {
        id: 'stats-modal',
        label: 'Statistik Lanjutan & Frekuensi Kata',
        category: 'Tinjau',
        icon: BarChart3,
        run: closeAnd(() => setStatsModalOpen(true)),
      },
      {
        id: 'mail-merge',
        label: 'Buka Mail Merge (CSV / Excel)',
        category: 'Produktivitas',
        icon: Mail,
        run: closeAnd(() => setMailMergeOpen(true)),
      },
      {
        id: 'settings',
        label: 'Pengaturan Aplikasi & Cadangan ZIP',
        category: 'Aplikasi',
        icon: Settings,
        run: closeAnd(() => setSettingsOpen(true)),
      },
      {
        id: 'presentation',
        label: settings.presentationMode
          ? 'Keluar Mode Baca / Presentasi'
          : 'Aktifkan Mode Baca / Presentasi',
        category: 'Tampilan',
        icon: BookOpen,
        run: closeAnd(() =>
          updateSettings({ presentationMode: !settings.presentationMode }),
        ),
      },
      {
        id: 'focus-mode',
        label: settings.focusMode ? 'Keluar Mode Fokus' : 'Aktifkan Mode Fokus',
        category: 'Tampilan',
        icon: Maximize2,
        run: closeAnd(() => updateSettings({ focusMode: !settings.focusMode })),
      },
      {
        id: 'typewriter-mode',
        label: settings.typewriterMode
          ? 'Nonaktifkan Gulir Mesin Tik'
          : 'Aktifkan Gulir Mesin Tik (Typewriter)',
        category: 'Tampilan',
        icon: Command,
        run: closeAnd(() => updateSettings({ typewriterMode: !settings.typewriterMode })),
      },
      {
        id: 'theme-toggle',
        label: settings.theme === 'light' ? 'Aktifkan Mode Gelap' : 'Aktifkan Mode Terang',
        category: 'Tampilan',
        icon: settings.theme === 'light' ? Moon : Sun,
        run: closeAnd(() =>
          updateSettings({ theme: settings.theme === 'light' ? 'dark' : 'light' }),
        ),
      },
      {
        id: 'fmt-bold',
        label: 'Format: Teks Tebal',
        category: 'Format',
        shortcut: 'Ctrl+B',
        icon: Bold,
        run: closeAnd(() => editor?.chain().focus().toggleBold().run()),
      },
      {
        id: 'fmt-italic',
        label: 'Format: Teks Miring',
        category: 'Format',
        shortcut: 'Ctrl+I',
        icon: Italic,
        run: closeAnd(() => editor?.chain().focus().toggleItalic().run()),
      },
      {
        id: 'fmt-underline',
        label: 'Format: Garis Bawah',
        category: 'Format',
        shortcut: 'Ctrl+U',
        icon: Underline,
        run: closeAnd(() => editor?.chain().focus().toggleUnderline().run()),
      },
      {
        id: 'ins-table',
        label: 'Sisipkan Tabel (3×3)',
        category: 'Sisipkan',
        icon: Table,
        run: closeAnd(() =>
          editor?.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(),
        ),
      },
      {
        id: 'ins-toc',
        label: 'Sisipkan Daftar Isi Otomatis',
        category: 'Sisipkan',
        icon: ListTree,
        run: closeAnd(() => editor?.chain().focus().insertToc().run()),
      },
      {
        id: 'ins-math',
        label: 'Sisipkan Persamaan Matematika (KaTeX)',
        category: 'Sisipkan',
        icon: Sigma,
        run: closeAnd(() => setMathModalOpen(true, null)),
      },
      {
        id: 'ins-symbol',
        label: 'Sisipkan Simbol & Karakter Khusus',
        category: 'Sisipkan',
        icon: Sparkles,
        run: closeAnd(() => setSymbolModalOpen(true)),
      },
      {
        id: 'ins-chart',
        label: 'Sisipkan Grafik Data (Chart.js)',
        category: 'Sisipkan',
        icon: BarChart3,
        run: closeAnd(() => setChartModalOpen(true, null)),
      },
    ];
    return list;
  }, [
    activeDoc,
    activeDocId,
    createDocument,
    editor,
    saveDocumentNow,
    setChartModalOpen,
    setFileMenuOpen,
    setFindReplaceOpen,
    setMailMergeOpen,
    setMathModalOpen,
    setOpen,
    setSettingsOpen,
    setStatsModalOpen,
    setSymbolModalOpen,
    settings.focusMode,
    settings.presentationMode,
    settings.theme,
    settings.typewriterMode,
    showToast,
    updateSettings,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter(
      (c) =>
        c.label.toLowerCase().includes(q) || c.category.toLowerCase().includes(q),
    );
  }, [commands, query]);

  if (!isOpen) return null;

  const clampedIdx = Math.min(selectedIndex, Math.max(0, filtered.length - 1));

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-slate-950/45 flex items-start justify-center pt-20 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Palet Perintah LokalDoc"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow-2xl overflow-hidden text-slate-900 dark:text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 px-3.5 py-2.5 border-b border-slate-200 dark:border-slate-800">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setSelectedIndex((i) => Math.min(filtered.length - 1, i + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setSelectedIndex((i) => Math.max(0, i - 1));
              } else if (e.key === 'Enter' && filtered[clampedIdx]) {
                e.preventDefault();
                filtered[clampedIdx].run();
              }
            }}
            placeholder="Ketik perintah atau tindakan yang ingin dijalankan..."
            aria-label="Cari perintah"
            className="flex-1 bg-transparent text-sm focus:outline-none placeholder-slate-400"
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Tutup Palet Perintah"
            className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto py-1.5" role="listbox">
          {filtered.length === 0 ? (
            <div className="px-4 py-8 text-center text-xs text-slate-500">
              Tidak ada perintah yang cocok dengan "{query}".
            </div>
          ) : (
            filtered.map((cmd, idx) => {
              const Icon = cmd.icon;
              const isSelected = idx === clampedIdx;
              return (
                <button
                  key={cmd.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={cmd.run}
                  className={`w-full px-3.5 py-2 flex items-center justify-between gap-3 text-left text-xs transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-200'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/50 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="w-4 h-4 shrink-0 opacity-75" />
                    <span className="truncate font-medium">{cmd.label}</span>
                    <span className="text-[10px] text-slate-400 dark:text-slate-500 shrink-0">
                      {cmd.category}
                    </span>
                  </span>
                  {cmd.shortcut && (
                    <kbd className="px-1.5 py-0.5 text-[10px] font-mono rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 shrink-0">
                      {cmd.shortcut}
                    </kbd>
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

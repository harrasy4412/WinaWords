import { useEffect, useState } from 'react';
import type { Editor } from '@tiptap/react';
import {
  AlertCircle,
  Check,
  FileText,
  Loader2,
  Maximize2,
  Moon,
  Redo2,
  Save,
  Sun,
  Undo2,
} from 'lucide-react';
import { useDocStore } from '../store/useDocStore';

interface TitleBarProps {
  editor: Editor | null;
}

export function TitleBar({ editor }: TitleBarProps) {
  const activeDocId = useDocStore((s) => s.activeDocId);
  const documents = useDocStore((s) => s.documents);
  const saveStatus = useDocStore((s) => s.saveStatus);
  const saveError = useDocStore((s) => s.saveError);
  const settings = useDocStore((s) => s.settings);
  const renameDocument = useDocStore((s) => s.renameDocument);
  const saveDocumentNow = useDocStore((s) => s.saveDocumentNow);
  const updateSettings = useDocStore((s) => s.updateSettings);
  const showToast = useDocStore((s) => s.showToast);

  const activeDoc = documents.find((d) => d.id === activeDocId) ?? null;
  const [titleDraft, setTitleDraft] = useState(activeDoc?.title ?? '');
  const [isEditingTitle, setIsEditingTitle] = useState(false);

  useEffect(() => {
    setTitleDraft(activeDoc?.title ?? '');
    setIsEditingTitle(false);
  }, [activeDoc?.id, activeDoc?.title]);

  const commitTitle = () => {
    setIsEditingTitle(false);
    if (!activeDoc) return;
    const trimmed = titleDraft.trim();
    if (trimmed && trimmed !== activeDoc.title) {
      void renameDocument(activeDoc.id, trimmed);
    } else {
      setTitleDraft(activeDoc.title);
    }
  };

  const handleManualSave = () => {
    if (!activeDoc) return;
    void saveDocumentNow(activeDoc.id).then(() => {
      showToast('success', 'Dokumen tersimpan ke penyimpanan lokal.');
    });
  };

  return (
    <header className="no-print h-11 bg-[#1e40af] dark:bg-slate-900 text-white border-b border-blue-800/40 dark:border-slate-800 px-3 flex items-center justify-between gap-4 select-none shrink-0">
      {/* Zone 1: Brand + Quick Access Toolbar */}
      <div className="flex items-center gap-2 shrink-0">
        <div className="flex items-center gap-2 pr-2 border-r border-white/20 dark:border-slate-700">
          <FileText className="w-4 h-4 text-blue-100" aria-hidden="true" />
          <span className="font-semibold text-sm tracking-tight whitespace-nowrap">
            LokalDoc
          </span>
        </div>

        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={handleManualSave}
            title="Simpan sekarang (Ctrl+S)"
            className="p-1.5 rounded hover:bg-white/15 active:bg-white/20 transition-colors cursor-pointer"
            aria-label="Simpan sekarang"
          >
            <Save className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => editor?.chain().focus().undo().run()}
            disabled={!editor?.can().undo()}
            title="Urungkan (Ctrl+Z)"
            className="p-1.5 rounded hover:bg-white/15 disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
            aria-label="Urungkan"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => editor?.chain().focus().redo().run()}
            disabled={!editor?.can().redo()}
            title="Ulangi (Ctrl+Y)"
            className="p-1.5 rounded hover:bg-white/15 disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
            aria-label="Ulangi"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Zone 2: Editable Document Title & Auto-save indicator */}
      <div className="flex items-center justify-center gap-3 min-w-0 flex-1 max-w-xl">
        {activeDoc && (
          <>
            {isEditingTitle ? (
              <input
                type="text"
                value={titleDraft}
                autoFocus
                onChange={(e) => setTitleDraft(e.target.value)}
                onBlur={commitTitle}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitTitle();
                  if (e.key === 'Escape') {
                    setTitleDraft(activeDoc.title);
                    setIsEditingTitle(false);
                  }
                }}
                aria-label="Nama dokumen"
                className="bg-white/15 text-white placeholder-white/60 text-xs sm:text-sm font-medium px-2.5 py-1 rounded border border-white/40 focus:outline-none focus:border-white w-56 sm:w-72 text-center"
              />
            ) : (
              <button
                type="button"
                onClick={() => setIsEditingTitle(true)}
                title="Klik untuk mengganti nama dokumen"
                className="text-xs sm:text-sm font-medium truncate max-w-[200px] sm:max-w-[320px] px-2 py-1 rounded hover:bg-white/15 transition-colors cursor-text"
              >
                {activeDoc.title}
              </button>
            )}

            <span className="hidden md:flex items-center gap-1.5 text-xs text-blue-100/90 dark:text-slate-400 whitespace-nowrap shrink-0">
              {saveStatus === 'saved' && (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
                  <span>Tersimpan otomatis</span>
                </>
              )}
              {saveStatus === 'saving' && (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-200" aria-hidden="true" />
                  <span>Menyimpan...</span>
                </>
              )}
              {saveStatus === 'unsaved' && (
                <span>Belum disimpan</span>
              )}
              {saveStatus === 'error' && (
                <span className="flex items-center gap-1 text-amber-200" title={saveError ?? undefined}>
                  <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Gagal menyimpan</span>
                </span>
              )}
            </span>
          </>
        )}
      </div>

      {/* Zone 3: Theme & Focus Mode Quick Controls */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() =>
            updateSettings({ theme: settings.theme === 'light' ? 'dark' : 'light' })
          }
          title={settings.theme === 'light' ? 'Aktifkan Mode Gelap' : 'Aktifkan Mode Terang'}
          className="p-1.5 rounded hover:bg-white/15 transition-colors cursor-pointer"
          aria-label="Ubah tema warna"
        >
          {settings.theme === 'light' ? (
            <Moon className="w-4 h-4" />
          ) : (
            <Sun className="w-4 h-4" />
          )}
        </button>

        <button
          type="button"
          onClick={() => updateSettings({ focusMode: !settings.focusMode })}
          title="Mode Fokus (Esc untuk keluar)"
          className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium bg-white/10 hover:bg-white/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Mode Fokus</span>
        </button>
      </div>
    </header>
  );
}

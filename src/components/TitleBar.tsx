import { useEffect, useState } from 'react';
import type { Editor } from '@tiptap/react';
import {
  AlertCircle,
  Check,
  Command,
  FileText,
  FolderOpen,
  HardDriveDownload,
  Loader2,
  Maximize2,
  Moon,
  Redo2,
  Save,
  Settings,
  Sun,
  Undo2,
} from 'lucide-react';
import { openDocxFromDisk, saveDocxToDisk } from '../lib/fileSystem';
import { getUILabels } from '../lib/i18n';
import { useDocStore } from '../store/useDocStore';
import { PWAInstallButton } from './PWAInstallButton';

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
  const createDocument = useDocStore((s) => s.createDocument);
  const updateSettings = useDocStore((s) => s.updateSettings);
  const setCommandPaletteOpen = useDocStore((s) => s.setCommandPaletteOpen);
  const setSettingsOpen = useDocStore((s) => s.setSettingsOpen);
  const showToast = useDocStore((s) => s.showToast);

  const labels = getUILabels(settings.language);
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

  const handleOpenDiskDocx = async () => {
    try {
      const res = await openDocxFromDisk();
      if (res) {
        await createDocument('kosong', res.title, res.content);
        showToast('success', `Berhasil membuka "${res.title}.docx".`);
      }
    } catch {
      showToast('error', 'Gagal membuka berkas .docx dari komputer.');
    }
  };

  const handleSaveDiskDocx = async () => {
    if (!activeDoc) return;
    try {
      const res = await saveDocxToDisk(activeDoc);
      if (res.saved) {
        showToast('success', `Disimpan ke "${res.filename}".`);
      }
    } catch {
      showToast('error', 'Gagal menyimpan berkas .docx ke disk.');
    }
  };

  return (
    <header className="no-print h-11 bg-[#1e40af] dark:bg-slate-900 text-white border-b border-blue-800/40 dark:border-slate-800 px-3 flex items-center justify-between gap-3 select-none shrink-0">
      {/* Zone 1: Brand + Quick Access Toolbar */}
      <div className="flex items-center gap-2 shrink-0">
        <div className="flex items-center gap-2 pr-2 border-r border-white/20 dark:border-slate-700">
          <FileText className="w-4 h-4 text-blue-100" aria-hidden="true" />
          <span className="font-semibold text-sm tracking-tight whitespace-nowrap">
            {labels.appName}
          </span>
        </div>

        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={handleManualSave}
            title={labels.saveNow}
            className="p-1.5 rounded hover:bg-white/15 active:bg-white/20 transition-colors cursor-pointer"
            aria-label={labels.saveNow}
          >
            <Save className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => void handleOpenDiskDocx()}
            title={labels.openFromDisk}
            className="p-1.5 rounded hover:bg-white/15 active:bg-white/20 transition-colors cursor-pointer"
            aria-label={labels.openFromDisk}
          >
            <FolderOpen className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => void handleSaveDiskDocx()}
            title={labels.saveToDisk}
            className="p-1.5 rounded hover:bg-white/15 active:bg-white/20 transition-colors cursor-pointer"
            aria-label={labels.saveToDisk}
          >
            <HardDriveDownload className="w-3.5 h-3.5" />
          </button>
          <div className="w-px h-4 bg-white/20 mx-0.5" />
          <button
            type="button"
            onClick={() => editor?.chain().focus().undo().run()}
            disabled={!editor?.can().undo()}
            title={labels.undo}
            className="p-1.5 rounded hover:bg-white/15 disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
            aria-label={labels.undo}
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => editor?.chain().focus().redo().run()}
            disabled={!editor?.can().redo()}
            title={labels.redo}
            className="p-1.5 rounded hover:bg-white/15 disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
            aria-label={labels.redo}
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
                className="bg-white/15 text-white placeholder-white/60 text-xs sm:text-sm font-medium px-2.5 py-1 rounded border border-white/40 focus:outline-none focus:border-white w-52 sm:w-72 text-center"
              />
            ) : (
              <button
                type="button"
                onClick={() => setIsEditingTitle(true)}
                title="Klik untuk mengganti nama dokumen"
                className="text-xs sm:text-sm font-medium truncate max-w-[160px] sm:max-w-[300px] px-2 py-1 rounded hover:bg-white/15 transition-colors cursor-text"
              >
                {activeDoc.title}
              </button>
            )}

            <span className="hidden md:flex items-center gap-1.5 text-xs text-blue-100/90 dark:text-slate-400 whitespace-nowrap shrink-0">
              {saveStatus === 'saved' && (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
                  <span>{labels.autoSaved}</span>
                </>
              )}
              {saveStatus === 'saving' && (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-200" aria-hidden="true" />
                  <span>{labels.saving}</span>
                </>
              )}
              {saveStatus === 'unsaved' && <span>{labels.unsaved}</span>}
              {saveStatus === 'error' && (
                <span className="flex items-center gap-1 text-amber-200" title={saveError ?? undefined}>
                  <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{labels.saveError}</span>
                </span>
              )}
            </span>
          </>
        )}
      </div>

      {/* Zone 3: Command Palette, PWA Install, Settings, Theme & Focus Mode */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => setCommandPaletteOpen(true)}
          title={labels.commandPalette}
          aria-label={labels.commandPalette}
          className="hidden lg:flex items-center gap-1.5 px-2 py-1 rounded text-xs bg-white/10 hover:bg-white/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Command className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="font-mono text-[10px]">Ctrl+K</span>
        </button>

        <PWAInstallButton />

        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          title={labels.settings}
          aria-label={labels.settings}
          className="p-1.5 rounded hover:bg-white/15 transition-colors cursor-pointer"
        >
          <Settings className="w-4 h-4" />
        </button>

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
          title={`${labels.focusMode} (Esc)`}
          className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium bg-white/10 hover:bg-white/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{labels.focusMode}</span>
        </button>
      </div>
    </header>
  );
}

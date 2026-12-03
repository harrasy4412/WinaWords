import { useEffect } from 'react';
import type { Editor } from '@tiptap/react';
import { exportToPdf } from '../lib/exporters';
import { useDocStore } from '../store/useDocStore';

export function useKeyboardShortcuts(editor: Editor | null) {
  const activeDocId = useDocStore((s) => s.activeDocId);
  const documents = useDocStore((s) => s.documents);
  const saveDocumentNow = useDocStore((s) => s.saveDocumentNow);
  const setFindReplaceOpen = useDocStore((s) => s.setFindReplaceOpen);
  const setFileMenuOpen = useDocStore((s) => s.setFileMenuOpen);
  const updateSettings = useDocStore((s) => s.updateSettings);
  const settings = useDocStore((s) => s.settings);
  const showToast = useDocStore((s) => s.showToast);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;

      if (mod && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (activeDocId) {
          void saveDocumentNow(activeDocId).then(() => {
            showToast('success', 'Dokumen tersimpan ke penyimpanan lokal.');
          });
        }
        return;
      }

      if (mod && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        const doc = documents.find((d) => d.id === activeDocId);
        if (doc) exportToPdf(doc);
        return;
      }

      if (mod && (e.key.toLowerCase() === 'f' || e.key.toLowerCase() === 'h')) {
        e.preventDefault();
        setFindReplaceOpen(true);
        return;
      }

      if (mod && e.altKey && ['1', '2', '3'].includes(e.key)) {
        e.preventDefault();
        const level = Number(e.key) as 1 | 2 | 3;
        editor?.chain().focus().toggleHeading({ level }).run();
        return;
      }

      if (e.key === 'Escape') {
        if (settings.focusMode) {
          updateSettings({ focusMode: false });
        }
        setFileMenuOpen(false);
        setFindReplaceOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    activeDocId,
    documents,
    editor,
    saveDocumentNow,
    setFileMenuOpen,
    setFindReplaceOpen,
    settings.focusMode,
    showToast,
    updateSettings,
  ]);
}

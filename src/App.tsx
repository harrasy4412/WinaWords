import { useEffect, useMemo, useRef, useState } from 'react';
import { useEditor } from '@tiptap/react';
import { AlertCircle, CheckCircle2, Info, Loader2, X } from 'lucide-react';
import { ContextMenu } from './components/ContextMenu';
import { DocumentTabs } from './components/DocumentTabs';
import { EditorWorkspace } from './components/EditorWorkspace';
import { FileMenuModal } from './components/FileMenuModal';
import { FindReplacePanel } from './components/FindReplacePanel';
import { Ribbon } from './components/Ribbon';
import { StatusBar } from './components/StatusBar';
import { TitleBar } from './components/TitleBar';
import { useAutoSave } from './hooks/useAutoSave';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { createEditorExtensions } from './lib/extensions';
import { useDocStore } from './store/useDocStore';

export default function App() {
  const initialized = useDocStore((s) => s.initialized);
  const documents = useDocStore((s) => s.documents);
  const activeDocId = useDocStore((s) => s.activeDocId);
  const settings = useDocStore((s) => s.settings);
  const toast = useDocStore((s) => s.toast);
  const initStore = useDocStore((s) => s.initStore);
  const updateDocumentContent = useDocStore((s) => s.updateDocumentContent);
  const clearToast = useDocStore((s) => s.clearToast);

  const activeDoc = documents.find((d) => d.id === activeDocId) ?? null;

  const [pageCount, setPageCount] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [contextMenuPos, setContextMenuPos] = useState<{ x: number; y: number } | null>(null);
  const [, setSelectionTick] = useState(0);

  // Track activeDocId in ref so TipTap onUpdate always writes to current document
  const activeDocIdRef = useRef<string | null>(activeDocId);
  const isHydratingRef = useRef(false);

  useEffect(() => {
    activeDocIdRef.current = activeDocId;
  }, [activeDocId]);

  useEffect(() => {
    void initStore();
  }, [initStore]);

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', settings.theme === 'dark');
  }, [settings.theme]);

  const extensions = useMemo(() => createEditorExtensions(), []);

  const editor = useEditor({
    extensions,
    content: activeDoc?.content ?? '<p></p>',
    editorProps: {
      attributes: {
        class: 'lokaldoc-editor',
        spellcheck: 'true',
      },
    },
    onUpdate: ({ editor: ed }) => {
      if (isHydratingRef.current) return;
      const docId = activeDocIdRef.current;
      if (!docId) return;
      const html = ed.getHTML();
      const charCountStorage = ed.storage.characterCount as
        | { words: () => number; characters: () => number }
        | undefined;
      const words = charCountStorage?.words?.();
      const chars = charCountStorage?.characters?.();
      updateDocumentContent(docId, html, words, chars);
    },
    onSelectionUpdate: () => {
      setSelectionTick((t) => (t + 1) % 10000);
    },
    onTransaction: () => {
      setSelectionTick((t) => (t + 1) % 10000);
    },
  });

  // Sync editor content whenever switching documents or importing
  const lastLoadedDocKeyRef = useRef<string>('');
  useEffect(() => {
    if (!editor || !activeDoc) return;
    const key = `${activeDoc.id}`;
    if (lastLoadedDocKeyRef.current !== key) {
      lastLoadedDocKeyRef.current = key;
      isHydratingRef.current = true;
      editor.commands.setContent(activeDoc.content || '<p></p>', {
        emitUpdate: false,
      });
      isHydratingRef.current = false;
      setCurrentPage(1);
    }
  }, [editor, activeDoc]);

  useAutoSave(activeDocId, activeDoc?.content);
  useKeyboardShortcuts(editor);

  if (!initialized || !activeDoc) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-slate-100 dark:bg-slate-950 text-slate-700 dark:text-slate-300">
        <div className="flex items-center gap-2.5 text-sm">
          <Loader2 className="w-4 h-4 animate-spin text-blue-700 dark:text-blue-400" />
          <span>Memuat LokalDoc...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {!settings.focusMode && (
        <>
          <TitleBar editor={editor} />
          <Ribbon editor={editor} pageCount={pageCount} />
          <DocumentTabs />
        </>
      )}

      <EditorWorkspace
        editor={editor}
        activeDoc={activeDoc}
        pageCount={pageCount}
        onPageCountChange={setPageCount}
        onCurrentPageChange={setCurrentPage}
        onOpenContextMenu={(x, y) => setContextMenuPos({ x, y })}
      />

      {!settings.focusMode && (
        <StatusBar
          pageCount={pageCount}
          currentPage={currentPage}
          wordCount={activeDoc.wordCount}
          charCount={activeDoc.charCount}
        />
      )}

      <FindReplacePanel editor={editor} />
      <ContextMenu
        editor={editor}
        position={contextMenuPos}
        onClose={() => setContextMenuPos(null)}
      />
      <FileMenuModal />

      {/* Toast Notifications */}
      {toast && (
        <div
          role="status"
          className={`no-print fixed bottom-10 right-5 z-50 flex items-center gap-2.5 px-3.5 py-2.5 rounded-md shadow-lg border text-xs font-medium max-w-sm ${
            toast.type === 'error'
              ? 'bg-red-50 dark:bg-red-950 border-red-200 dark:border-red-800 text-red-800 dark:text-red-200'
              : toast.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100'
          }`}
        >
          {toast.type === 'error' && <AlertCircle className="w-4 h-4 shrink-0" />}
          {toast.type === 'success' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
          {toast.type === 'info' && <Info className="w-4 h-4 shrink-0 text-blue-600" />}
          <span className="flex-1">{toast.text}</span>
          <button
            type="button"
            onClick={clearToast}
            aria-label="Tutup pemberitahuan"
            className="p-0.5 rounded hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

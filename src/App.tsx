import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useEditor } from '@tiptap/react';
import { AlertCircle, CheckCircle2, Info, Loader2, X } from 'lucide-react';
import { ContextMenu } from './components/ContextMenu';
import { DocumentTabs } from './components/DocumentTabs';
import { EditorWorkspace, PAGE_GAP_PX } from './components/EditorWorkspace';
import { FindReplacePanel } from './components/FindReplacePanel';
import { OfflineIndicator } from './components/OfflineIndicator';
import { Ribbon } from './components/Ribbon';
import { StatusBar } from './components/StatusBar';
import { TitleBar } from './components/TitleBar';
import { useAutoSave } from './hooks/useAutoSave';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { createEditorExtensions, type AutocorrectConfig } from './lib/extensions';
import { paginationPluginKey, type PaginationMetrics } from './lib/pagination';
import { useDocStore } from './store/useDocStore';
import { PAPER_DIMENSIONS, resolvePageMargins } from './types/document';

const FileMenuModal = lazy(() =>
  import('./components/FileMenuModal').then((m) => ({ default: m.FileMenuModal })),
);
const MathEditorModal = lazy(() =>
  import('./components/modals/MathEditorModal').then((m) => ({
    default: m.MathEditorModal,
  })),
);
const SymbolPickerModal = lazy(() =>
  import('./components/modals/SymbolPickerModal').then((m) => ({
    default: m.SymbolPickerModal,
  })),
);
const ChartEditorModal = lazy(() =>
  import('./components/modals/ChartEditorModal').then((m) => ({
    default: m.ChartEditorModal,
  })),
);
const StyleEditorModal = lazy(() =>
  import('./components/modals/StyleEditorModal').then((m) => ({
    default: m.StyleEditorModal,
  })),
);
const CommandPaletteModal = lazy(() =>
  import('./components/modals/CommandPaletteModal').then((m) => ({
    default: m.CommandPaletteModal,
  })),
);
const MailMergeModal = lazy(() =>
  import('./components/modals/MailMergeModal').then((m) => ({
    default: m.MailMergeModal,
  })),
);
const SettingsModal = lazy(() =>
  import('./components/modals/SettingsModal').then((m) => ({
    default: m.SettingsModal,
  })),
);
const AdvancedStatsModal = lazy(() =>
  import('./components/modals/AdvancedStatsModal').then((m) => ({
    default: m.AdvancedStatsModal,
  })),
);
const PresentationView = lazy(() =>
  import('./components/PresentationView').then((m) => ({
    default: m.PresentationView,
  })),
);

const MM_TO_PX = 96 / 25.4;

export default function App() {
  const initialized = useDocStore((s) => s.initialized);
  const documents = useDocStore((s) => s.documents);
  const activeDocId = useDocStore((s) => s.activeDocId);
  const settings = useDocStore((s) => s.settings);
  const customStyles = useDocStore((s) => s.customStyles);
  const autocorrectEntries = useDocStore((s) => s.autocorrectEntries);
  const toast = useDocStore((s) => s.toast);
  const initStore = useDocStore((s) => s.initStore);
  const updateDocumentContent = useDocStore((s) => s.updateDocumentContent);
  const clearToast = useDocStore((s) => s.clearToast);

  const activeDoc = documents.find((d) => d.id === activeDocId) ?? null;

  const [pageCount, setPageCount] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [contextMenuPos, setContextMenuPos] = useState<{ x: number; y: number } | null>(null);
  const [headerFooterEditRequest, setHeaderFooterEditRequest] = useState<{
    pageNum: number;
    area: 'header' | 'footer';
  } | null>(null);
  const [, setSelectionTick] = useState(0);

  const activeDocIdRef = useRef<string | null>(activeDocId);
  const isHydratingRef = useRef(false);

  const autocorrectRef = useRef<AutocorrectConfig>({
    autocorrectEnabled: settings.autocorrectEnabled,
    smartQuotesEnabled: settings.smartQuotesEnabled,
    entries: autocorrectEntries,
  });

  useEffect(() => {
    autocorrectRef.current = {
      autocorrectEnabled: settings.autocorrectEnabled,
      smartQuotesEnabled: settings.smartQuotesEnabled,
      entries: autocorrectEntries,
    };
  }, [settings.autocorrectEnabled, settings.smartQuotesEnabled, autocorrectEntries]);

  const metricsRef = useRef<PaginationMetrics>({
    pageWidthPx: 794,
    pageHeightPx: 1123,
    topMarginPx: 96,
    bottomMarginPx: 96,
    leftMarginPx: 96,
    rightMarginPx: 96,
    gapPx: PAGE_GAP_PX,
    headerFooter: {
      enabled: false,
      differentFirstPage: false,
      firstPageHeaderText: '',
      firstPageFooterText: '',
      headerText: '',
      footerText: '',
      showPageNumbers: true,
    },
    onEditHeaderFooter: (pageNum, area) => setHeaderFooterEditRequest({ pageNum, area }),
  });

  useEffect(() => {
    activeDocIdRef.current = activeDocId;
  }, [activeDocId]);

  useEffect(() => {
    void initStore();
  }, [initStore]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', settings.theme === 'dark');
  }, [settings.theme]);

  // Apply custom Style Gallery & defaultFont CSS variables globally
  useEffect(() => {
    const root = document.documentElement.style;
    root.setProperty(
      '--style-normal-font',
      settings.defaultFont || customStyles.normal.fontFamily,
    );
    root.setProperty('--style-normal-size', customStyles.normal.fontSize);
    root.setProperty('--style-normal-color', customStyles.normal.color);
    root.setProperty('--style-normal-lh', customStyles.normal.lineHeight);

    root.setProperty('--style-h1-font', customStyles.heading1.fontFamily);
    root.setProperty('--style-h1-size', customStyles.heading1.fontSize);
    root.setProperty('--style-h1-color', customStyles.heading1.color);
    root.setProperty('--style-h1-lh', customStyles.heading1.lineHeight);

    root.setProperty('--style-h2-font', customStyles.heading2.fontFamily);
    root.setProperty('--style-h2-size', customStyles.heading2.fontSize);
    root.setProperty('--style-h2-color', customStyles.heading2.color);
    root.setProperty('--style-h2-lh', customStyles.heading2.lineHeight);

    root.setProperty('--style-h3-font', customStyles.heading3.fontFamily);
    root.setProperty('--style-h3-size', customStyles.heading3.fontSize);
    root.setProperty('--style-h3-color', customStyles.heading3.color);
    root.setProperty('--style-h3-lh', customStyles.heading3.lineHeight);

    root.setProperty('--style-quote-font', customStyles.quote.fontFamily);
    root.setProperty('--style-quote-size', customStyles.quote.fontSize);
    root.setProperty('--style-quote-color', customStyles.quote.color);

    root.setProperty('--style-code-font', customStyles.code.fontFamily);
    root.setProperty('--style-code-size', customStyles.code.fontSize);
    root.setProperty('--style-code-color', customStyles.code.color);
  }, [customStyles, settings.defaultFont]);

  const extensions = useMemo(
    () =>
      createEditorExtensions(
        () => metricsRef.current,
        () => autocorrectRef.current,
      ),
    [],
  );

  const editor = useEditor({
    extensions,
    content: activeDoc?.content ?? '<p></p>',
    editorProps: {
      attributes: {
        class: 'lokaldoc-editor',
        spellcheck: 'true',
        role: 'textbox',
        'aria-multiline': 'true',
        'aria-label': 'Area penulisan dokumen',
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
    onTransaction: ({ editor: ed }) => {
      const pState = paginationPluginKey.getState(ed.state);
      if (pState && pState.totalPages !== pageCount) {
        setPageCount(pState.totalPages);
      }
      setSelectionTick((t) => (t + 1) % 10000);
    },
  });

  useEffect(() => {
    if (!activeDoc) return;
    const dims = PAPER_DIMENSIONS[activeDoc.pageSetup.size];
    const margins = resolvePageMargins(activeDoc.pageSetup);
    const isLandscape = activeDoc.pageSetup.orientation === 'landscape';
    const wMm = isLandscape ? dims.heightMm : dims.widthMm;
    const hMm = isLandscape ? dims.widthMm : dims.heightMm;

    metricsRef.current = {
      pageWidthPx: Math.round(wMm * MM_TO_PX),
      pageHeightPx: Math.round(hMm * MM_TO_PX),
      topMarginPx: Math.round(margins.topMm * MM_TO_PX),
      bottomMarginPx: Math.round(margins.bottomMm * MM_TO_PX),
      leftMarginPx: Math.round(margins.leftMm * MM_TO_PX),
      rightMarginPx: Math.round(margins.rightMm * MM_TO_PX),
      gapPx: PAGE_GAP_PX,
      headerFooter: activeDoc.headerFooter,
      onEditHeaderFooter: (pageNum, area) => setHeaderFooterEditRequest({ pageNum, area }),
    };

    if (editor && !editor.isDestroyed) {
      const tr = editor.state.tr.setMeta('addToHistory', false);
      editor.view.dispatch(tr);
    }
  }, [activeDoc, editor]);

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
      <OfflineIndicator />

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
        onCurrentPageChange={setCurrentPage}
        onOpenContextMenu={(x, y) => setContextMenuPos({ x, y })}
        headerFooterEditRequest={headerFooterEditRequest}
        onCloseHeaderFooterEdit={() => setHeaderFooterEditRequest(null)}
        onRequestEditHeaderFooter={(pageNum, area) =>
          setHeaderFooterEditRequest({ pageNum, area })
        }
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

      <Suspense fallback={null}>
        <FileMenuModal />
        <MathEditorModal editor={editor} />
        <SymbolPickerModal editor={editor} />
        <ChartEditorModal editor={editor} />
        <StyleEditorModal />
        <CommandPaletteModal editor={editor} />
        <MailMergeModal editor={editor} />
        <SettingsModal />
        <AdvancedStatsModal pageCount={pageCount} />
        {settings.presentationMode && <PresentationView doc={activeDoc} />}
      </Suspense>

      {toast && (
        <div
          role="status"
          aria-live="polite"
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

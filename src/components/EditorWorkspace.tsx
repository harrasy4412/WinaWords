import { useEffect, useRef, useState } from 'react';
import { EditorContent, type Editor } from '@tiptap/react';
import { AlertTriangle, Check, Minimize2, RotateCcw, X } from 'lucide-react';
import { applyFormatToEditor } from '../lib/extensions';
import { useDocStore } from '../store/useDocStore';
import {
  PAPER_DIMENSIONS,
  resolvePageMargins,
  type LokalDocument,
} from '../types/document';
import { Ruler } from './Ruler';

interface EditorWorkspaceProps {
  editor: Editor | null;
  activeDoc: LokalDocument;
  pageCount: number;
  onCurrentPageChange: (page: number) => void;
  onOpenContextMenu: (x: number, y: number) => void;
  headerFooterEditRequest: { pageNum: number; area: 'header' | 'footer' } | null;
  onCloseHeaderFooterEdit: () => void;
  onRequestEditHeaderFooter: (pageNum: number, area: 'header' | 'footer') => void;
}

const MM_TO_PX = 96 / 25.4;
export const PAGE_GAP_PX = 24;

function formatTokens(text: string, page: number, total: number): string {
  return text
    .replace(/\{PAGE\}/gi, String(page))
    .replace(/\{TOTAL\}/gi, String(total));
}

export function EditorWorkspace({
  editor,
  activeDoc,
  pageCount,
  onCurrentPageChange,
  onOpenContextMenu,
  headerFooterEditRequest,
  onCloseHeaderFooterEdit,
  onRequestEditHeaderFooter,
}: EditorWorkspaceProps) {
  const settings = useDocStore((s) => s.settings);
  const updateSettings = useDocStore((s) => s.updateSettings);
  const updateHeaderFooter = useDocStore((s) => s.updateHeaderFooter);
  const formatPainterStyle = useDocStore((s) => s.formatPainterStyle);
  const setFormatPainterStyle = useDocStore((s) => s.setFormatPainterStyle);
  const recoveryDraft = useDocStore((s) => s.recoveryDraft);
  const applyRecoveryDraft = useDocStore((s) => s.applyRecoveryDraft);
  const dismissRecoveryDraft = useDocStore((s) => s.dismissRecoveryDraft);
  const storageQuota = useDocStore((s) => s.storageQuota);
  const setSettingsOpen = useDocStore((s) => s.setSettingsOpen);
  const showToast = useDocStore((s) => s.showToast);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const [hfDraft, setHfDraft] = useState('');

  const dims = PAPER_DIMENSIONS[activeDoc.pageSetup.size];
  const margins = resolvePageMargins(activeDoc.pageSetup);
  const isLandscape = activeDoc.pageSetup.orientation === 'landscape';

  const paperWidthMm = isLandscape ? dims.heightMm : dims.widthMm;
  const paperHeightMm = isLandscape ? dims.widthMm : dims.heightMm;

  const paperWidthPx = Math.round(paperWidthMm * MM_TO_PX);
  const paperHeightPx = Math.round(paperHeightMm * MM_TO_PX);

  const scale = settings.zoom / 100;
  const totalStackHeightPx =
    pageCount * paperHeightPx + Math.max(0, pageCount - 1) * PAGE_GAP_PX;

  useEffect(() => {
    if (!headerFooterEditRequest) return;
    const { pageNum, area } = headerFooterEditRequest;
    const hf = activeDoc.headerFooter;
    const isFirst = hf.differentFirstPage && pageNum === 1;
    if (area === 'header') {
      setHfDraft(isFirst ? hf.firstPageHeaderText : hf.headerText);
    } else {
      setHfDraft(isFirst ? hf.firstPageFooterText : hf.footerText);
    }
  }, [headerFooterEditRequest, activeDoc.headerFooter]);

  // Typewriter scrolling: keep active cursor vertically centered when enabled
  useEffect(() => {
    if (!editor || !settings.typewriterMode) return;
    const onSelectionUpdate = () => {
      const container = scrollContainerRef.current;
      if (!container || editor.isDestroyed) return;
      try {
        const pos = editor.state.selection.head;
        const coords = editor.view.coordsAtPos(pos);
        const containerRect = container.getBoundingClientRect();
        const cursorRelativeY = coords.top - containerRect.top + container.scrollTop;
        const targetScrollTop = Math.max(0, cursorRelativeY - container.clientHeight * 0.45);
        container.scrollTo({ top: targetScrollTop, behavior: 'smooth' });
      } catch {
        // ignore out-of-range pos
      }
    };
    editor.on('selectionUpdate', onSelectionUpdate);
    return () => {
      editor.off('selectionUpdate', onSelectionUpdate);
    };
  }, [editor, settings.typewriterMode]);

  const saveHeaderFooterInline = () => {
    if (!headerFooterEditRequest) return;
    const { pageNum, area } = headerFooterEditRequest;
    const hf = activeDoc.headerFooter;
    const isFirst = hf.differentFirstPage && pageNum === 1;
    if (area === 'header') {
      void updateHeaderFooter(
        activeDoc.id,
        isFirst
          ? { enabled: true, firstPageHeaderText: hfDraft }
          : { enabled: true, headerText: hfDraft },
      );
    } else {
      void updateHeaderFooter(
        activeDoc.id,
        isFirst
          ? { enabled: true, firstPageFooterText: hfDraft }
          : { enabled: true, footerText: hfDraft },
      );
    }
    onCloseHeaderFooterEdit();
  };

  const handleScroll = () => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const scaledPitch = (paperHeightPx + PAGE_GAP_PX) * scale;
    const current = Math.min(
      pageCount,
      Math.max(1, Math.floor((container.scrollTop + scaledPitch * 0.35) / scaledPitch) + 1),
    );
    onCurrentPageChange(current);
  };

  const handlePaperMouseUp = () => {
    if (!editor || !formatPainterStyle) return;
    applyFormatToEditor(editor, formatPainterStyle);
    setFormatPainterStyle(null);
    showToast('info', 'Format berhasil diterapkan ke pilihan teks.');
  };

  // Collect live footnotes and endnotes
  const footnotes: { id: string; text: string; index: number; pos: number }[] = [];
  const endnotes: { id: string; text: string; index: number; pos: number }[] = [];
  if (editor) {
    editor.state.doc.descendants((node, pos) => {
      if (node.type.name === 'footnoteRef') {
        footnotes.push({
          id: String(node.attrs.id || pos),
          text: String(node.attrs.noteText || ''),
          index: footnotes.length + 1,
          pos,
        });
      } else if (node.type.name === 'endnoteRef') {
        endnotes.push({
          id: String(node.attrs.id || pos),
          text: String(node.attrs.noteText || ''),
          index: endnotes.length + 1,
          pos,
        });
      }
    });
  }

  const hf = activeDoc.headerFooter;
  const page1Header = hf.enabled
    ? formatTokens(
        hf.differentFirstPage ? hf.firstPageHeaderText : hf.headerText,
        1,
        pageCount,
      )
    : '';
  const lastPageFooterRaw = hf.enabled
    ? hf.differentFirstPage && pageCount === 1
      ? hf.firstPageFooterText
      : hf.footerText ||
        (hf.showPageNumbers && !(hf.differentFirstPage && pageCount === 1)
          ? 'Halaman {PAGE} dari {TOTAL}'
          : '')
    : '';
  const lastPageFooter = formatTokens(lastPageFooterRaw, pageCount, pageCount);

  return (
    <div className="flex-1 flex flex-col min-h-0 relative bg-slate-200/90 dark:bg-slate-950">
      {settings.showRuler && !settings.focusMode && (
        <Ruler
          docId={activeDoc.id}
          editor={editor}
          pageSetup={activeDoc.pageSetup}
          zoom={settings.zoom}
        />
      )}

      {/* Crash Recovery Banner */}
      {recoveryDraft && (
        <div
          role="alert"
          className="no-print bg-amber-50 dark:bg-amber-950/70 border-b border-amber-200 dark:border-amber-800 px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900 dark:text-amber-100"
        >
          <div className="flex items-center gap-2">
            <RotateCcw className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
            <span>
              Ditemukan draf pemulihan otomatis untuk <strong>{recoveryDraft.title}</strong> dari sesi sebelumnya.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void applyRecoveryDraft()}
              className="px-2.5 py-1 rounded bg-amber-700 text-white font-medium hover:bg-amber-800 cursor-pointer"
            >
              Pulihkan Draf
            </button>
            <button
              type="button"
              onClick={dismissRecoveryDraft}
              className="px-2.5 py-1 rounded border border-amber-300 dark:border-amber-700 hover:bg-amber-100 dark:hover:bg-amber-900 cursor-pointer"
            >
              Abaikan
            </button>
          </div>
        </div>
      )}

      {/* Storage Quota Warning */}
      {storageQuota.nearLimit && (
        <div
          role="status"
          className="no-print bg-red-50 dark:bg-red-950/70 border-b border-red-200 dark:border-red-900 px-4 py-1.5 flex items-center justify-between gap-2 text-xs text-red-800 dark:text-red-200"
        >
          <span className="flex items-center gap-2">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>
              Penyimpanan lokal terpakai {storageQuota.percentUsed}%. Sebaiknya ekspor cadangan ZIP sekarang.
            </span>
          </span>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="underline font-medium cursor-pointer shrink-0"
          >
            Buka Cadangan
          </button>
        </div>
      )}

      {settings.focusMode && (
        <button
          type="button"
          onClick={() => updateSettings({ focusMode: false })}
          className="no-print fixed top-4 right-5 z-40 flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-white/95 dark:bg-slate-900/95 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-700 shadow-md hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
        >
          <Minimize2 className="w-3.5 h-3.5" />
          <span>Keluar Mode Fokus (Esc)</span>
        </button>
      )}

      {/* Direct Header/Footer Inline Editor Modal */}
      {headerFooterEditRequest && (
        <div className="no-print fixed top-28 left-1/2 -translate-x-1/2 z-50 w-full max-w-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg shadow-2xl p-4 text-slate-900 dark:text-slate-100 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold">
              Sunting {headerFooterEditRequest.area === 'header' ? 'Header' : 'Footer'}{' '}
              (Halaman {headerFooterEditRequest.pageNum}
              {hf.differentFirstPage && headerFooterEditRequest.pageNum === 1
                ? ' · Halaman Pertama'
                : ''}
              )
            </span>
            <button
              type="button"
              onClick={onCloseHeaderFooterEdit}
              className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <input
            type="text"
            value={hfDraft}
            onChange={(e) => setHfDraft(e.target.value)}
            autoFocus
            placeholder="Ketik teks... gunakan {PAGE} dan {TOTAL}"
            onKeyDown={(e) => {
              if (e.key === 'Enter') saveHeaderFooterInline();
            }}
            className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 focus:outline-none focus:border-blue-600"
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setHfDraft((v) => `${v}{PAGE}`)}
                className="px-2 py-1 text-[11px] rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-mono cursor-pointer"
              >
                + {'{PAGE}'}
              </button>
              <button
                type="button"
                onClick={() => setHfDraft((v) => `${v}{TOTAL}`)}
                className="px-2 py-1 text-[11px] rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-mono cursor-pointer"
              >
                + {'{TOTAL}'}
              </button>
            </div>

            <label className="flex items-center gap-1.5 text-[11px] cursor-pointer">
              <input
                type="checkbox"
                checked={hf.differentFirstPage}
                onChange={(e) =>
                  void updateHeaderFooter(activeDoc.id, {
                    differentFirstPage: e.target.checked,
                  })
                }
                className="accent-blue-700"
              />
              <span>Halaman pertama berbeda</span>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onCloseHeaderFooterEdit}
              className="px-3 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={saveHeaderFooterInline}
              className="flex items-center gap-1 px-3 py-1 text-xs font-medium rounded bg-[#1e40af] text-white hover:bg-blue-800 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Terapkan</span>
            </button>
          </div>
        </div>
      )}

      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className={`print-only-container flex-1 overflow-auto px-4 sm:px-8 flex justify-center items-start ${
          settings.typewriterMode ? 'py-[35vh]' : 'py-6'
        }`}
      >
        <div
          style={{
            width: `${paperWidthPx * scale}px`,
            minHeight: `${totalStackHeightPx * scale}px`,
          }}
          className="shrink-0 relative"
        >
          <div
            onMouseUp={handlePaperMouseUp}
            onContextMenu={(e) => {
              e.preventDefault();
              onOpenContextMenu(e.clientX, e.clientY);
            }}
            className={`print-paper-sheet relative origin-top-left ${
              formatPainterStyle ? 'cursor-crosshair' : ''
            }`}
            style={{
              width: `${paperWidthPx}px`,
              minHeight: `${totalStackHeightPx}px`,
              transform: `scale(${scale})`,
              ['--page-margin-left' as string]: `${margins.leftMm}mm`,
              ['--page-margin-right' as string]: `${margins.rightMm}mm`,
            }}
          >
            {/* Visual Multi-Page White Backdrops */}
            <div className="lokaldoc-page-backdrop no-print pointer-events-none absolute inset-0 z-0">
              {Array.from({ length: pageCount }).map((_, idx) => (
                <div
                  key={idx}
                  style={{
                    top: `${idx * (paperHeightPx + PAGE_GAP_PX)}px`,
                    height: `${paperHeightPx}px`,
                  }}
                  className="absolute left-0 right-0 bg-white shadow-[0_2px_18px_rgba(15,23,42,0.13)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.55)] border border-slate-300/70 dark:border-slate-800"
                />
              ))}
            </div>

            {/* Page 1 Editable Header Zone */}
            <div
              onDoubleClick={(e) => {
                e.stopPropagation();
                onRequestEditHeaderFooter(1, 'header');
              }}
              title="Klik ganda untuk menyunting header halaman 1"
              className="no-print relative z-10 flex items-center justify-between text-[9.5pt] text-slate-500 cursor-pointer hover:bg-blue-50/40 transition-colors"
              style={{
                height: `${margins.topMm}mm`,
                paddingLeft: `${margins.leftMm}mm`,
                paddingRight: `${margins.rightMm}mm`,
              }}
            >
              <span className="truncate">{page1Header}</span>
              {!hf.enabled && (
                <span className="text-[10px] text-slate-300 opacity-0 hover:opacity-100 transition-opacity">
                  Klik ganda untuk Header
                </span>
              )}
            </div>

            {/* Main Continuous ProseMirror Content Flow */}
            <div
              className="relative z-10"
              style={{
                paddingLeft: `${margins.leftMm}mm`,
                paddingRight: `${margins.rightMm}mm`,
              }}
            >
              <EditorContent editor={editor} />

              {(footnotes.length > 0 || endnotes.length > 0) && (
                <div className="mt-8 pt-3 border-t border-slate-300 space-y-4 text-[9.5pt] text-slate-700">
                  {footnotes.length > 0 && (
                    <div>
                      <div className="text-[8.5pt] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                        Catatan Kaki
                      </div>
                      <ol className="list-decimal pl-5 space-y-0.5">
                        {footnotes.map((fn) => (
                          <li key={fn.id}>
                            <button
                              type="button"
                              onClick={() =>
                                editor?.chain().focus().setTextSelection(fn.pos).scrollIntoView().run()
                              }
                              className="text-left hover:text-blue-700 cursor-pointer"
                            >
                              {fn.text}
                            </button>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}

                  {endnotes.length > 0 && (
                    <div>
                      <div className="text-[8.5pt] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                        Catatan Akhir
                      </div>
                      <ol className="list-[lower-roman] pl-5 space-y-0.5">
                        {endnotes.map((en) => (
                          <li key={en.id}>
                            <button
                              type="button"
                              onClick={() =>
                                editor?.chain().focus().setTextSelection(en.pos).scrollIntoView().run()
                              }
                              className="text-left hover:text-purple-700 cursor-pointer"
                            >
                              {en.text}
                            </button>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Last Page Editable Footer Zone */}
            <div
              onDoubleClick={(e) => {
                e.stopPropagation();
                onRequestEditHeaderFooter(pageCount, 'footer');
              }}
              title={`Klik ganda untuk menyunting footer halaman ${pageCount}`}
              className="no-print absolute bottom-0 left-0 right-0 z-10 flex items-center justify-between text-[9.5pt] text-slate-500 cursor-pointer hover:bg-blue-50/40 transition-colors tabular-nums"
              style={{
                height: `${margins.bottomMm}mm`,
                paddingLeft: `${margins.leftMm}mm`,
                paddingRight: `${margins.rightMm}mm`,
              }}
            >
              <span className="truncate">{lastPageFooter}</span>
              <span className="text-[10px] text-slate-400">
                Hal. {pageCount}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

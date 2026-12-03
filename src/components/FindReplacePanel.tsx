import { useCallback, useEffect, useState } from 'react';
import type { Editor } from '@tiptap/react';
import { ChevronDown, ChevronUp, Replace, Search, X } from 'lucide-react';
import { useDocStore } from '../store/useDocStore';

interface FindReplacePanelProps {
  editor: Editor | null;
}

interface MatchRange {
  from: number;
  to: number;
}

function findMatchesInDoc(
  editor: Editor,
  query: string,
  matchCase: boolean,
): MatchRange[] {
  if (!query) return [];
  const results: MatchRange[] = [];
  const needle = matchCase ? query : query.toLowerCase();

  editor.state.doc.descendants((node, pos) => {
    if (!node.isText || !node.text) return;
    const haystack = matchCase ? node.text : node.text.toLowerCase();
    let idx = haystack.indexOf(needle);
    while (idx !== -1) {
      results.push({
        from: pos + idx,
        to: pos + idx + query.length,
      });
      idx = haystack.indexOf(needle, idx + Math.max(1, needle.length));
    }
  });

  return results;
}

export function FindReplacePanel({ editor }: FindReplacePanelProps) {
  const isFindReplaceOpen = useDocStore((s) => s.isFindReplaceOpen);
  const setFindReplaceOpen = useDocStore((s) => s.setFindReplaceOpen);
  const showToast = useDocStore((s) => s.showToast);

  const [findQuery, setFindQuery] = useState('');
  const [replaceQuery, setReplaceQuery] = useState('');
  const [matchCase, setMatchCase] = useState(false);
  const [matches, setMatches] = useState<MatchRange[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);

  const refreshMatches = useCallback(
    (preserveIndex = false) => {
      if (!editor || !findQuery) {
        setMatches([]);
        setActiveIndex(-1);
        editor?.commands.clearSearchHighlights();
        return;
      }
      const found = findMatchesInDoc(editor, findQuery, matchCase);
      setMatches(found);
      if (found.length === 0) {
        setActiveIndex(-1);
        editor.commands.clearSearchHighlights();
      } else {
        const nextIdx = preserveIndex && activeIndex >= 0 ? Math.min(activeIndex, found.length - 1) : 0;
        setActiveIndex(nextIdx);
        editor.commands.setSearchHighlights(found, nextIdx);
      }
    },
    [editor, findQuery, matchCase, activeIndex],
  );

  useEffect(() => {
    if (!isFindReplaceOpen) {
      editor?.commands.clearSearchHighlights();
      return;
    }
    refreshMatches(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFindReplaceOpen, findQuery, matchCase]);

  const jumpToMatch = (idx: number) => {
    if (!editor || matches.length === 0) return;
    const normalized = ((idx % matches.length) + matches.length) % matches.length;
    setActiveIndex(normalized);
    const target = matches[normalized];
    editor.commands.setSearchHighlights(matches, normalized);
    editor.chain().setTextSelection(target).scrollIntoView().run();
  };

  const handleReplaceCurrent = () => {
    if (!editor || matches.length === 0 || activeIndex < 0) return;
    const target = matches[activeIndex];
    editor
      .chain()
      .focus()
      .insertContentAt(target, replaceQuery)
      .run();
    setTimeout(() => refreshMatches(true), 0);
  };

  const handleReplaceAll = () => {
    if (!editor || matches.length === 0) return;
    const count = matches.length;
    const { tr } = editor.state;
    for (let i = matches.length - 1; i >= 0; i--) {
      const m = matches[i];
      tr.insertText(replaceQuery, m.from, m.to);
    }
    editor.view.dispatch(tr);
    showToast('success', `${count} kecocokan berhasil diganti.`);
    setTimeout(() => refreshMatches(false), 0);
  };

  const handleClose = () => {
    editor?.commands.clearSearchHighlights();
    setFindReplaceOpen(false);
  };

  if (!isFindReplaceOpen) return null;

  return (
    <div
      className="no-print fixed top-28 right-5 z-40 w-80 sm:w-96 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow-xl p-3.5 text-slate-900 dark:text-slate-100"
      role="dialog"
      aria-label="Cari dan Ganti Teks"
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-1.5 text-xs font-semibold">
          <Search className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
          <span>Cari &amp; Ganti</span>
        </div>
        <button
          type="button"
          onClick={handleClose}
          aria-label="Tutup Cari dan Ganti"
          className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="space-y-2.5">
        {/* Find input */}
        <div className="flex items-center gap-1.5">
          <div className="relative flex-1">
            <input
              type="text"
              value={findQuery}
              onChange={(e) => setFindQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  jumpToMatch(e.shiftKey ? activeIndex - 1 : activeIndex + 1);
                }
              }}
              placeholder="Cari teks..."
              autoFocus
              className="w-full px-2.5 py-1.5 pr-16 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 focus:outline-none focus:border-blue-600"
            />
            {findQuery && (
              <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                {matches.length > 0 ? `${activeIndex + 1}/${matches.length}` : '0'}
              </span>
            )}
          </div>
          <button
            type="button"
            disabled={matches.length === 0}
            onClick={() => jumpToMatch(activeIndex - 1)}
            title="Sebelumnya"
            className="p-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
          >
            <ChevronUp className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={matches.length === 0}
            onClick={() => jumpToMatch(activeIndex + 1)}
            title="Berikutnya"
            className="p-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
          >
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Replace input */}
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={replaceQuery}
            onChange={(e) => setReplaceQuery(e.target.value)}
            placeholder="Ganti dengan..."
            className="flex-1 px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 focus:outline-none focus:border-blue-600"
          />
          <button
            type="button"
            disabled={matches.length === 0}
            onClick={handleReplaceCurrent}
            title="Ganti kecocokan saat ini"
            className="px-2.5 py-1.5 text-xs font-medium rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer whitespace-nowrap"
          >
            Ganti
          </button>
          <button
            type="button"
            disabled={matches.length === 0}
            onClick={handleReplaceAll}
            title="Ganti semua kecocokan"
            className="px-2.5 py-1.5 text-xs font-medium rounded bg-[#1e40af] text-white hover:bg-blue-800 disabled:opacity-40 cursor-pointer flex items-center gap-1 whitespace-nowrap"
          >
            <Replace className="w-3 h-3" />
            <span>Semua</span>
          </button>
        </div>

        <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer select-none pt-0.5">
          <input
            type="checkbox"
            checked={matchCase}
            onChange={(e) => setMatchCase(e.target.checked)}
            className="accent-blue-700 rounded cursor-pointer"
          />
          <span>Cocokkan huruf besar/kecil (Match Case)</span>
        </label>
      </div>
    </div>
  );
}

import { NodeViewWrapper, type NodeViewProps } from '@tiptap/react';
import { useState } from 'react';
import { Check, Trash2, X } from 'lucide-react';

function toRoman(num: number): string {
  const map: [number, string][] = [
    [10, 'x'],
    [9, 'ix'],
    [5, 'v'],
    [4, 'iv'],
    [1, 'i'],
  ];
  let n = Math.max(1, num);
  let res = '';
  for (const [val, sym] of map) {
    while (n >= val) {
      res += sym;
      n -= val;
    }
  }
  return res;
}

export function NoteRefNodeView({
  node,
  editor,
  getPos,
  updateAttributes,
  deleteNode,
  selected,
}: NodeViewProps) {
  const isEndnote = node.type.name === 'endnoteRef';
  const noteText = (node.attrs.noteText as string) || '';
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(noteText);

  // Calculate live sequential number in document order
  const currentPos = typeof getPos === 'function' ? getPos() : -1;
  let index = 1;
  if (typeof currentPos === 'number' && currentPos >= 0) {
    let count = 0;
    editor.state.doc.descendants((child, pos) => {
      if (child.type.name === node.type.name) {
        count += 1;
        if (pos === currentPos) {
          index = count;
          return false;
        }
      }
      return true;
    });
  }

  const label = isEndnote ? toRoman(index) : String(index);

  return (
    <NodeViewWrapper as="span" className="relative inline-block align-baseline">
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setDraft(noteText);
          setOpen((v) => !v);
        }}
        title={`${isEndnote ? 'Catatan Akhir' : 'Catatan Kaki'} ${label}: ${noteText}`}
        className={`${
          isEndnote ? 'lokaldoc-endnote-ref' : 'lokaldoc-footnote-ref'
        } ${selected ? 'ring-2 ring-blue-600' : ''}`}
        contentEditable={false}
      >
        {label}
      </button>

      {open && (
        <div
          className="no-print absolute left-0 top-6 z-40 w-64 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-xl p-2.5 text-slate-900 dark:text-slate-100"
          contentEditable={false}
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-semibold">
              {isEndnote ? `Catatan Akhir (${label})` : `Catatan Kaki [${label}]`}
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="p-0.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <textarea
            rows={2}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Isi catatan..."
            className="w-full px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 focus:outline-none focus:border-blue-600"
          />
          <div className="flex items-center justify-between mt-1.5">
            <button
              type="button"
              onClick={deleteNode}
              className="flex items-center gap-1 text-[11px] text-red-600 hover:underline cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              <span>Hapus</span>
            </button>
            <button
              type="button"
              onClick={() => {
                updateAttributes({ noteText: draft });
                setOpen(false);
              }}
              className="flex items-center gap-1 px-2 py-1 rounded bg-[#1e40af] text-white text-[11px] font-medium cursor-pointer"
            >
              <Check className="w-3 h-3" />
              <span>Simpan</span>
            </button>
          </div>
        </div>
      )}
    </NodeViewWrapper>
  );
}

import { NodeViewWrapper, type NodeViewProps } from '@tiptap/react';
import { ListTree, RefreshCw } from 'lucide-react';
import { getPageNumberForPos } from '../../lib/pagination';
import type { TocItem } from '../../types/document';

export function TocNodeView({ node, editor, updateAttributes, selected }: NodeViewProps) {
  const items = (node.attrs.items as TocItem[]) || [];

  const handleRefresh = () => {
    const collected: TocItem[] = [];
    editor.state.doc.descendants((child, pos) => {
      if (child.type.name === 'heading') {
        const level = Number(child.attrs.level || 1) as 1 | 2 | 3;
        if (level >= 1 && level <= 3) {
          const text = child.textContent.trim();
          if (text) {
            collected.push({
              id: `toc-${pos}`,
              level,
              text,
              page: getPageNumberForPos(editor.state, pos),
              pos,
            });
          }
        }
      }
    });
    updateAttributes({ items: collected });
  };

  const handleJump = (item: TocItem) => {
    // Re-locate heading dynamically in case positions shifted since last refresh
    let targetPos = item.pos;
    editor.state.doc.descendants((child, pos) => {
      if (
        child.type.name === 'heading' &&
        Number(child.attrs.level || 1) === item.level &&
        child.textContent.trim() === item.text
      ) {
        targetPos = pos + 1;
        return false;
      }
      return true;
    });

    const clamped = Math.min(Math.max(1, targetPos), editor.state.doc.content.size);
    editor.chain().focus().setTextSelection(clamped).scrollIntoView().run();
  };

  return (
    <NodeViewWrapper
      as="div"
      className={`lokaldoc-toc my-4 p-4 rounded-md border bg-slate-50/80 select-none ${
        selected ? 'border-blue-600 ring-2 ring-blue-500/20' : 'border-slate-300'
      }`}
      contentEditable={false}
    >
      <div className="flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-slate-200">
        <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm">
          <ListTree className="w-4 h-4 text-blue-700" aria-hidden="true" />
          <span>Daftar Isi</span>
        </div>
        <button
          type="button"
          onClick={handleRefresh}
          className="no-print flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium bg-white border border-slate-300 text-slate-700 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-300 transition-colors cursor-pointer"
        >
          <RefreshCw className="w-3 h-3" />
          <span>Perbarui Daftar Isi</span>
        </button>
      </div>

      {items.length === 0 ? (
        <p className="text-xs text-slate-500 italic py-2">
          Belum ada entri Heading 1–3. Tambahkan judul pada dokumen lalu klik &ldquo;Perbarui Daftar Isi&rdquo;.
        </p>
      ) : (
        <ul className="!list-none !pl-0 !m-0 space-y-1">
          {items.map((item) => (
            <li
              key={`${item.id}-${item.text}`}
              style={{ paddingLeft: `${(item.level - 1) * 18}px` }}
            >
              <button
                type="button"
                onClick={() => handleJump(item)}
                className="w-full flex items-baseline gap-2 py-1 px-1.5 rounded text-left hover:bg-blue-50/80 transition-colors cursor-pointer group"
              >
                <span
                  className={`text-slate-800 group-hover:text-blue-700 truncate ${
                    item.level === 1
                      ? 'font-semibold text-[11pt]'
                      : item.level === 2
                        ? 'font-medium text-[10.5pt]'
                        : 'text-[10pt] text-slate-600'
                  }`}
                >
                  {item.text}
                </span>
                <span className="flex-1 border-b border-dotted border-slate-300 mx-1" />
                <span className="text-[10pt] font-mono tabular-nums text-slate-500 group-hover:text-blue-700 shrink-0">
                  {item.page}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </NodeViewWrapper>
  );
}

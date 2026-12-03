import { useEffect, useRef } from 'react';
import type { Editor } from '@tiptap/react';
import {
  Bold,
  ClipboardPaste,
  Columns,
  Copy,
  Eraser,
  Italic,
  Rows,
  Scissors,
  Table as TableIcon,
  Trash2,
  Underline,
} from 'lucide-react';
import { useDocStore } from '../store/useDocStore';

interface ContextMenuProps {
  editor: Editor | null;
  position: { x: number; y: number } | null;
  onClose: () => void;
}

export function ContextMenu({ editor, position, onClose }: ContextMenuProps) {
  const menuRef = useRef<HTMLDivElement | null>(null);
  const showToast = useDocStore((s) => s.showToast);

  useEffect(() => {
    if (!position) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [position, onClose]);

  if (!position || !editor) return null;

  const menuWidth = 224;
  const menuHeight = editor.isActive('table') ? 390 : 270;
  const left = Math.min(position.x, window.innerWidth - menuWidth - 12);
  const top = Math.min(position.y, window.innerHeight - menuHeight - 12);

  const getSelectedText = () => {
    const { from, to } = editor.state.selection;
    return editor.state.doc.textBetween(from, to, '\n');
  };

  const handleCopy = async () => {
    const text = getSelectedText();
    if (text) {
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        document.execCommand('copy');
      }
    }
    onClose();
  };

  const handleCut = async () => {
    const text = getSelectedText();
    if (text) {
      try {
        await navigator.clipboard.writeText(text);
        editor.chain().focus().deleteSelection().run();
      } catch {
        document.execCommand('cut');
      }
    }
    onClose();
  };

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        editor.chain().focus().insertContent(text).run();
      }
    } catch {
      showToast(
        'info',
        'Gunakan Ctrl+V untuk menempel teks karena izin papan klip dibatasi peramban.',
      );
    }
    onClose();
  };

  const itemClass =
    'w-full px-3 py-1.5 text-left text-xs flex items-center justify-between gap-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer';

  return (
    <div
      ref={menuRef}
      style={{ left: `${Math.max(8, left)}px`, top: `${Math.max(8, top)}px` }}
      className="no-print fixed z-50 w-56 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md shadow-xl py-1.5 select-none"
      role="menu"
    >
      <button type="button" onClick={() => void handleCut()} className={itemClass}>
        <span className="flex items-center gap-2">
          <Scissors className="w-3.5 h-3.5 text-slate-500" />
          <span>Potong</span>
        </span>
        <span className="text-[10px] text-slate-400">Ctrl+X</span>
      </button>
      <button type="button" onClick={() => void handleCopy()} className={itemClass}>
        <span className="flex items-center gap-2">
          <Copy className="w-3.5 h-3.5 text-slate-500" />
          <span>Salin</span>
        </span>
        <span className="text-[10px] text-slate-400">Ctrl+C</span>
      </button>
      <button type="button" onClick={() => void handlePaste()} className={itemClass}>
        <span className="flex items-center gap-2">
          <ClipboardPaste className="w-3.5 h-3.5 text-slate-500" />
          <span>Tempel</span>
        </span>
        <span className="text-[10px] text-slate-400">Ctrl+V</span>
      </button>
      <button type="button" onClick={() => void handlePaste()} className={itemClass}>
        <span className="flex items-center gap-2">
          <ClipboardPaste className="w-3.5 h-3.5 text-slate-500" />
          <span>Tempel Tanpa Format</span>
        </span>
        <span className="text-[10px] text-slate-400">Ctrl+Shift+V</span>
      </button>

      <div className="my-1 border-t border-slate-200 dark:border-slate-800" />

      <button
        type="button"
        onClick={() => {
          editor.chain().focus().toggleBold().run();
          onClose();
        }}
        className={itemClass}
      >
        <span className="flex items-center gap-2">
          <Bold className="w-3.5 h-3.5 text-slate-500" />
          <span>Tebal</span>
        </span>
        <span className="text-[10px] text-slate-400">Ctrl+B</span>
      </button>
      <button
        type="button"
        onClick={() => {
          editor.chain().focus().toggleItalic().run();
          onClose();
        }}
        className={itemClass}
      >
        <span className="flex items-center gap-2">
          <Italic className="w-3.5 h-3.5 text-slate-500" />
          <span>Miring</span>
        </span>
        <span className="text-[10px] text-slate-400">Ctrl+I</span>
      </button>
      <button
        type="button"
        onClick={() => {
          editor.chain().focus().toggleUnderline().run();
          onClose();
        }}
        className={itemClass}
      >
        <span className="flex items-center gap-2">
          <Underline className="w-3.5 h-3.5 text-slate-500" />
          <span>Garis Bawah</span>
        </span>
        <span className="text-[10px] text-slate-400">Ctrl+U</span>
      </button>
      <button
        type="button"
        onClick={() => {
          editor.chain().focus().unsetAllMarks().clearNodes().run();
          onClose();
        }}
        className={itemClass}
      >
        <span className="flex items-center gap-2">
          <Eraser className="w-3.5 h-3.5 text-slate-500" />
          <span>Bersihkan Format</span>
        </span>
      </button>

      <div className="my-1 border-t border-slate-200 dark:border-slate-800" />

      <button
        type="button"
        onClick={() => {
          editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
          onClose();
        }}
        className={itemClass}
      >
        <span className="flex items-center gap-2">
          <TableIcon className="w-3.5 h-3.5 text-slate-500" />
          <span>Sisipkan Tabel (3×3)</span>
        </span>
      </button>

      {editor.isActive('table') && (
        <>
          <div className="my-1 border-t border-slate-200 dark:border-slate-800" />
          <button
            type="button"
            onClick={() => {
              editor.chain().focus().addRowAfter().run();
              onClose();
            }}
            className={itemClass}
          >
            <span className="flex items-center gap-2">
              <Rows className="w-3.5 h-3.5 text-slate-500" />
              <span>Tambah Baris di Bawah</span>
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              editor.chain().focus().addColumnAfter().run();
              onClose();
            }}
            className={itemClass}
          >
            <span className="flex items-center gap-2">
              <Columns className="w-3.5 h-3.5 text-slate-500" />
              <span>Tambah Kolom di Kanan</span>
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              editor.chain().focus().deleteRow().run();
              onClose();
            }}
            className={itemClass}
          >
            <span className="flex items-center gap-2 text-red-600 dark:text-red-400">
              <Trash2 className="w-3.5 h-3.5" />
              <span>Hapus Baris</span>
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              editor.chain().focus().deleteColumn().run();
              onClose();
            }}
            className={itemClass}
          >
            <span className="flex items-center gap-2 text-red-600 dark:text-red-400">
              <Trash2 className="w-3.5 h-3.5" />
              <span>Hapus Kolom</span>
            </span>
          </button>
        </>
      )}
    </div>
  );
}

import { useEffect, useState } from 'react';
import type { Editor } from '@tiptap/react';
import katex from 'katex';
import { Sigma, X } from 'lucide-react';
import { useDocStore } from '../../store/useDocStore';

interface MathEditorModalProps {
  editor: Editor | null;
}

const SNIPPETS = [
  { label: 'Pecahan', code: '\\frac{a}{b}' },
  { label: 'Akar', code: '\\sqrt{x}' },
  { label: 'Pangkat', code: 'x^{2}' },
  { label: 'Indeks', code: 'x_{i}' },
  { label: 'Sigma', code: '\\sum_{i=1}^{n} x_i' },
  { label: 'Integral', code: '\\int_{a}^{b} f(x)\\,dx' },
  { label: 'Limit', code: '\\lim_{x \\to \\infty}' },
  { label: 'Matriks', code: '\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}' },
  { label: 'Kuadrat', code: 'x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}' },
  { label: 'Pythagoras', code: 'a^2 + b^2 = c^2' },
];

export function MathEditorModal({ editor }: MathEditorModalProps) {
  const isOpen = useDocStore((s) => s.isMathModalOpen);
  const editing = useDocStore((s) => s.editingMathPos);
  const setOpen = useDocStore((s) => s.setMathModalOpen);

  const [latex, setLatex] = useState('E = mc^2');
  const [displayMode, setDisplayMode] = useState(true);

  useEffect(() => {
    if (isOpen) {
      if (editing) {
        setLatex(editing.latex);
        setDisplayMode(editing.displayMode);
      } else {
        setLatex('x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}');
        setDisplayMode(true);
      }
    }
  }, [isOpen, editing]);

  if (!isOpen) return null;

  const previewHtml = katex.renderToString(latex || '\\;', {
    throwOnError: false,
    displayMode,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editor || !latex.trim()) return;

    if (editing) {
      const node = editor.state.doc.nodeAt(editing.pos);
      if (node && (node.type.name === 'mathInline' || node.type.name === 'mathBlock')) {
        if (Boolean(node.attrs.displayMode) === displayMode) {
          const tr = editor.state.tr.setNodeMarkup(editing.pos, undefined, {
            latex: latex.trim(),
            displayMode,
          });
          editor.view.dispatch(tr);
        } else {
          editor
            .chain()
            .focus()
            .deleteRange({ from: editing.pos, to: editing.pos + node.nodeSize })
            .insertMath(latex.trim(), displayMode)
            .run();
        }
      }
    } else {
      editor.chain().focus().insertMath(latex.trim(), displayMode).run();
    }
    setOpen(false);
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Editor Rumus Matematika"
    >
      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow-2xl w-full max-w-lg p-5 text-slate-900 dark:text-slate-100 space-y-4"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Sigma className="w-4 h-4 text-blue-700 dark:text-blue-400" />
            <span>Editor Rumus Matematika (KaTeX Lokal)</span>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Quick LaTeX Snippets */}
        <div>
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1.5">
            Templat Cepat
          </div>
          <div className="flex flex-wrap gap-1.5">
            {SNIPPETS.map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => setLatex((prev) => (prev ? `${prev} ${s.code}` : s.code))}
                className="px-2 py-1 text-[11px] rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-blue-500 cursor-pointer"
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* Input */}
        <div className="space-y-1.5">
          <label className="block text-xs font-medium">Ekspresi LaTeX</label>
          <textarea
            rows={3}
            value={latex}
            onChange={(e) => setLatex(e.target.value)}
            placeholder="Contoh: \frac{a}{b} + \sqrt{c}"
            className="w-full px-3 py-2 text-xs font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 focus:outline-none focus:border-blue-600"
          />
        </div>

        {/* Display Mode */}
        <div className="flex items-center gap-4 text-xs">
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="radio"
              name="mathDisplay"
              checked={displayMode}
              onChange={() => setDisplayMode(true)}
              className="accent-blue-700"
            />
            <span>Blok Terpusat (Persamaan)</span>
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="radio"
              name="mathDisplay"
              checked={!displayMode}
              onChange={() => setDisplayMode(false)}
              className="accent-blue-700"
            />
            <span>Sebaris (Inline)</span>
          </label>
        </div>

        {/* Live Preview */}
        <div className="p-4 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 min-h-[72px] flex items-center justify-center overflow-x-auto">
          <div dangerouslySetInnerHTML={{ __html: previewHtml }} />
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="px-3 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            className="px-4 py-1.5 text-xs font-medium rounded bg-[#1e40af] text-white hover:bg-blue-800 cursor-pointer"
          >
            {editing ? 'Perbarui Rumus' : 'Sisipkan Rumus'}
          </button>
        </div>
      </form>
    </div>
  );
}

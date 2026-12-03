import { useState } from 'react';
import type { Editor } from '@tiptap/react';
import { Sparkles, X } from 'lucide-react';
import { useDocStore } from '../../store/useDocStore';

interface SymbolPickerModalProps {
  editor: Editor | null;
}

const SYMBOL_GROUPS: { name: string; symbols: string[] }[] = [
  {
    name: 'Matematika',
    symbols: ['±', '×', '÷', '≠', '≈', '≡', '≤', '≥', '∞', '√', '∛', '∑', '∏', '∫', '∂', '∇', '∈', '∉', '⊂', '∪', '∩', '∀', '∃', '∴', '°', '′', '″', '‰'],
  },
  {
    name: 'Yunani',
    symbols: ['α', 'β', 'γ', 'δ', 'ε', 'ζ', 'η', 'θ', 'ι', 'κ', 'λ', 'μ', 'ν', 'ξ', 'π', 'ρ', 'σ', 'τ', 'υ', 'φ', 'χ', 'ψ', 'ω', 'Δ', 'Θ', 'Λ', 'Σ', 'Φ', 'Ψ', 'Ω'],
  },
  {
    name: 'Mata Uang',
    symbols: ['Rp', '$', '€', '£', '¥', '₩', '₹', '฿', '₱', '₫', 'CHF', '¢'],
  },
  {
    name: 'Panah',
    symbols: ['←', '→', '↑', '↓', '↔', '↕', '⇐', '⇒', '⇑', '⇓', '⇔', '↗', '↘', '↙', '↖', '↪', '↩'],
  },
  {
    name: 'Tipografi & Tanda',
    symbols: ['©', '®', '™', '§', '¶', '†', '‡', '•', '◦', '▪', '…', '—', '–', '«', '»', '✓', '✗', '★', '☆', '☐', '☑', '☎', '✉'],
  },
];

export function SymbolPickerModal({ editor }: SymbolPickerModalProps) {
  const isOpen = useDocStore((s) => s.isSymbolModalOpen);
  const setOpen = useDocStore((s) => s.setSymbolModalOpen);
  const [activeGroup, setActiveGroup] = useState(SYMBOL_GROUPS[0].name);

  if (!isOpen) return null;

  const group = SYMBOL_GROUPS.find((g) => g.name === activeGroup) ?? SYMBOL_GROUPS[0];

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Pemilih Simbol dan Karakter Khusus"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow-2xl w-full max-w-md p-4 text-slate-900 dark:text-slate-100 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Sparkles className="w-4 h-4 text-blue-700 dark:text-blue-400" />
            <span>Simbol &amp; Karakter Khusus</span>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap gap-1 border-b border-slate-200 dark:border-slate-800 pb-2">
          {SYMBOL_GROUPS.map((g) => (
            <button
              key={g.name}
              type="button"
              onClick={() => setActiveGroup(g.name)}
              className={`px-2.5 py-1 rounded text-xs cursor-pointer transition-colors ${
                activeGroup === g.name
                  ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/60 dark:text-blue-200 font-medium'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {g.name}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1.5 max-h-60 overflow-y-auto">
          {group.symbols.map((sym) => (
            <button
              key={sym}
              type="button"
              onClick={() => {
                editor?.chain().focus().insertContent(sym).run();
                setOpen(false);
              }}
              className="h-10 rounded border border-slate-200 dark:border-slate-800 hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-950/60 flex items-center justify-center text-sm font-medium cursor-pointer transition-colors"
              title={`Sisipkan ${sym}`}
            >
              {sym}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

import { BarChart3, Clock, FileText, X } from 'lucide-react';
import { computeAdvancedStats } from '../../lib/stats';
import { useDocStore } from '../../store/useDocStore';

interface AdvancedStatsModalProps {
  pageCount: number;
}

export function AdvancedStatsModal({ pageCount }: AdvancedStatsModalProps) {
  const isOpen = useDocStore((s) => s.isStatsModalOpen);
  const setOpen = useDocStore((s) => s.setStatsModalOpen);
  const activeDocId = useDocStore((s) => s.activeDocId);
  const documents = useDocStore((s) => s.documents);

  const activeDoc = documents.find((d) => d.id === activeDocId) ?? null;

  if (!isOpen || !activeDoc) return null;

  const stats = computeAdvancedStats(activeDoc.content);
  const maxFreq = stats.topWords[0]?.count || 1;

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Statistik Dokumen Lanjutan"
    >
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow-2xl overflow-hidden text-slate-900 dark:text-slate-100">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-blue-700 dark:text-blue-400" />
            <h2 className="text-sm font-semibold">Statistik Dokumen Lanjutan</h2>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Tutup Statistik"
            className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 text-xs">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 tabular-nums">
            <div className="p-3 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
              <div className="text-[11px] text-slate-500">Halaman</div>
              <div className="text-lg font-bold mt-0.5">{pageCount}</div>
            </div>
            <div className="p-3 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
              <div className="text-[11px] text-slate-500">Jumlah Kata</div>
              <div className="text-lg font-bold mt-0.5">
                {stats.words.toLocaleString('id-ID')}
              </div>
            </div>
            <div className="p-3 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
              <div className="text-[11px] text-slate-500 flex items-center gap-1">
                <Clock className="w-3 h-3" />
                <span>Waktu Baca</span>
              </div>
              <div className="text-lg font-bold mt-0.5">
                {stats.readingTimeMinutes} mnt
              </div>
            </div>
            <div className="p-3 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
              <div className="text-[11px] text-slate-500">Paragraf</div>
              <div className="text-base font-semibold mt-0.5">
                {stats.paragraphs.toLocaleString('id-ID')}
              </div>
            </div>
            <div className="p-3 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
              <div className="text-[11px] text-slate-500">Kalimat</div>
              <div className="text-base font-semibold mt-0.5">
                {stats.sentences.toLocaleString('id-ID')}
              </div>
            </div>
            <div className="p-3 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
              <div className="text-[11px] text-slate-500">Karakter (Tanpa Spasi)</div>
              <div className="text-base font-semibold mt-0.5">
                {stats.charsWithoutSpaces.toLocaleString('id-ID')}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-slate-500" />
              <span>10 Kata Paling Sering Muncul</span>
            </div>
            {stats.topWords.length === 0 ? (
              <p className="text-slate-500 py-3">Belum cukup teks untuk analisis kata.</p>
            ) : (
              <div className="space-y-1.5">
                {stats.topWords.map((item) => (
                  <div key={item.word} className="flex items-center gap-2.5">
                    <span className="w-28 truncate font-medium">{item.word}</span>
                    <div className="flex-1 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-blue-600 rounded-full"
                        style={{ width: `${Math.round((item.count / maxFreq) * 100)}%` }}
                      />
                    </div>
                    <span className="w-8 text-right tabular-nums text-slate-500">
                      {item.count}×
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex justify-end bg-slate-50 dark:bg-slate-950">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="px-4 py-1.5 text-xs font-medium rounded bg-[#1e40af] text-white hover:bg-blue-800 cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}

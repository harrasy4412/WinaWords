import { FileText, Plus, X } from 'lucide-react';
import { useDocStore } from '../store/useDocStore';

export function DocumentTabs() {
  const openTabIds = useDocStore((s) => s.openTabIds);
  const activeDocId = useDocStore((s) => s.activeDocId);
  const documents = useDocStore((s) => s.documents);
  const setActiveDoc = useDocStore((s) => s.setActiveDoc);
  const closeTab = useDocStore((s) => s.closeTab);
  const createDocument = useDocStore((s) => s.createDocument);

  const openDocs = openTabIds
    .map((id) => documents.find((d) => d.id === id))
    .filter((d): d is NonNullable<typeof d> => Boolean(d));

  return (
    <div
      className="no-print h-8 bg-slate-100 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-2 flex items-end gap-1 overflow-x-auto select-none shrink-0"
      role="tablist"
      aria-label="Tab dokumen terbuka"
    >
      {openDocs.map((doc) => {
        const isActive = doc.id === activeDocId;
        return (
          <div
            key={doc.id}
            role="tab"
            aria-selected={isActive}
            onClick={() => setActiveDoc(doc.id)}
            className={`group flex items-center gap-2 h-7 px-3 rounded-t-md text-xs border border-b-0 max-w-[200px] cursor-pointer transition-colors shrink-0 ${
              isActive
                ? 'bg-slate-200/80 dark:bg-slate-950 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 font-medium'
                : 'bg-transparent border-transparent text-slate-600 dark:text-slate-400 hover:bg-slate-200/50 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <FileText className="w-3.5 h-3.5 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            <span className="truncate">{doc.title}</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                closeTab(doc.id);
              }}
              title="Tutup tab"
              aria-label={`Tutup ${doc.title}`}
              className="p-0.5 rounded opacity-60 group-hover:opacity-100 hover:bg-slate-300/70 dark:hover:bg-slate-700 transition-opacity cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        );
      })}

      <button
        type="button"
        onClick={() => void createDocument('kosong')}
        title="Buat dokumen baru"
        aria-label="Buat dokumen baru"
        className="h-6 px-2 mb-0.5 flex items-center gap-1 rounded text-xs text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
        <span className="hidden sm:inline">Baru</span>
      </button>
    </div>
  );
}

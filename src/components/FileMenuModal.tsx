import { useRef, useState } from 'react';
import {
  ArchiveRestore,
  ArrowLeft,
  BookmarkPlus,
  Check,
  Download,
  FileCode,
  FilePlus,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  HardDriveDownload,
  Pencil,
  Printer,
  Save,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { exportBackupZip, importBackupZip } from '../lib/backup';
import {
  exportToDocx,
  exportToHtml,
  exportToMarkdown,
  exportToPdf,
  exportToTxt,
  importDocumentFile,
} from '../lib/exporters';
import { openDocxFromDisk, saveDocxToDisk } from '../lib/fileSystem';
import { DOCUMENT_TEMPLATES } from '../lib/templates';
import { useDocStore } from '../store/useDocStore';
import type { TemplateCategory } from '../types/document';

type BackstageSection = 'baru' | 'buka' | 'simpan_ekspor' | 'impor';

const TEMPLATE_CATEGORIES: TemplateCategory[] = [
  'Semua',
  'Surat',
  'Laporan',
  'CV',
  'Proposal',
  'Invoice',
  'Notulen',
];

export function FileMenuModal() {
  const isFileMenuOpen = useDocStore((s) => s.isFileMenuOpen);
  const setFileMenuOpen = useDocStore((s) => s.setFileMenuOpen);
  const documents = useDocStore((s) => s.documents);
  const customTemplates = useDocStore((s) => s.customTemplates);
  const activeDocId = useDocStore((s) => s.activeDocId);
  const createDocument = useDocStore((s) => s.createDocument);
  const openDocument = useDocStore((s) => s.openDocument);
  const renameDocument = useDocStore((s) => s.renameDocument);
  const deleteDocument = useDocStore((s) => s.deleteDocument);
  const duplicateAsDocument = useDocStore((s) => s.duplicateAsDocument);
  const saveDocumentNow = useDocStore((s) => s.saveDocumentNow);
  const saveActiveDocAsTemplate = useDocStore((s) => s.saveActiveDocAsTemplate);
  const removeCustomTemplate = useDocStore((s) => s.removeCustomTemplate);
  const restoreFromBackupData = useDocStore((s) => s.restoreFromBackupData);
  const showToast = useDocStore((s) => s.showToast);

  const activeDoc = documents.find((d) => d.id === activeDocId) ?? null;

  const [section, setSection] = useState<BackstageSection>('buka');
  const [tplCategory, setTplCategory] = useState<TemplateCategory>('Semua');
  const [newTplName, setNewTplName] = useState('');
  const [newTplCat, setNewTplCat] = useState<Exclude<TemplateCategory, 'Semua'>>('Surat');
  const [newTplDesc, setNewTplDesc] = useState('');
  const [showSaveTplForm, setShowSaveTplForm] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [saveAsTitle, setSaveAsTitle] = useState(
    activeDoc ? `${activeDoc.title} (Salinan)` : 'Dokumen Baru',
  );
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [exportingDocx, setExportingDocx] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const zipInputRef = useRef<HTMLInputElement | null>(null);

  if (!isFileMenuOpen) return null;

  const allTemplates = [...customTemplates, ...DOCUMENT_TEMPLATES];
  const visibleTemplates =
    tplCategory === 'Semua'
      ? allTemplates
      : allTemplates.filter((t) => t.category === tplCategory);

  const filteredDocs = documents.filter((doc) =>
    doc.title.toLowerCase().includes(searchQuery.trim().toLowerCase()),
  );

  const formatDate = (ts: number) =>
    new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ts));

  const handleImportFiles = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    setImportError(null);
    setImporting(true);
    try {
      const { title, content } = await importDocumentFile(file);
      await createDocument('kosong', title, content);
      showToast('success', `Berhasil mengimpor "${title}".`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Berkas gagal diimpor.';
      setImportError(msg);
      showToast('error', msg);
    } finally {
      setImporting(false);
    }
  };

  const handleExportDocx = async () => {
    if (!activeDoc) return;
    setExportingDocx(true);
    try {
      await exportToDocx(activeDoc);
      showToast('success', `Dokumen diekspor ke "${activeDoc.title}.docx".`);
    } catch {
      showToast('error', 'Gagal mengekspor dokumen ke format .docx.');
    } finally {
      setExportingDocx(false);
    }
  };

  const handleOpenDiskDocx = async () => {
    try {
      const res = await openDocxFromDisk();
      if (res) {
        await createDocument('kosong', res.title, res.content);
        showToast('success', `Berhasil membuka "${res.title}.docx" dari disk.`);
      }
    } catch {
      showToast('error', 'Gagal membaca berkas .docx dari komputer.');
    }
  };

  const handleSaveDiskDocx = async () => {
    if (!activeDoc) return;
    try {
      const res = await saveDocxToDisk(activeDoc);
      if (res.saved) {
        showToast('success', `Berkas disimpan langsung ke "${res.filename}".`);
      }
    } catch {
      showToast('error', 'Gagal menyimpan berkas .docx ke disk.');
    }
  };

  const handleRestoreZip = async (file: File | undefined) => {
    if (!file) return;
    setImporting(true);
    setImportError(null);
    try {
      const data = await importBackupZip(file);
      const res = await restoreFromBackupData(data.documents, data.customTemplates);
      showToast(
        'success',
        `Berhasil memulihkan ${res.importedDocs} dokumen & ${res.importedTemplates} templat.`,
      );
      setFileMenuOpen(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal memulihkan arsip ZIP.';
      setImportError(msg);
      showToast('error', msg);
    } finally {
      setImporting(false);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[2px] flex items-stretch justify-start"
      role="dialog"
      aria-modal="true"
      aria-label="Menu File LokalDoc"
    >
      <div className="w-full max-w-5xl bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-2xl flex flex-col md:flex-row h-full overflow-hidden">
        {/* Left Navigation Sidebar */}
        <aside className="w-full md:w-60 bg-[#1e40af] dark:bg-slate-900 text-white p-4 flex flex-col justify-between shrink-0">
          <div>
            <button
              type="button"
              onClick={() => setFileMenuOpen(false)}
              className="flex items-center gap-2 text-xs font-medium text-blue-100 hover:text-white mb-6 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali ke Editor</span>
            </button>

            <h2 className="text-lg font-bold tracking-tight mb-4 px-2">Menu File</h2>

            <nav className="flex md:flex-col gap-1 overflow-x-auto">
              {[
                { id: 'baru', label: 'Dokumen Baru & Templat', icon: FilePlus },
                { id: 'buka', label: 'Buka & Terbaru', icon: FolderOpen },
                { id: 'simpan_ekspor', label: 'Simpan, Disk & Ekspor', icon: Download },
                { id: 'impor', label: 'Impor & Cadangan ZIP', icon: Upload },
              ].map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSection(item.id as BackstageSection);
                      if (item.id === 'simpan_ekspor' && activeDoc) {
                        setSaveAsTitle(`${activeDoc.title} (Salinan)`);
                      }
                    }}
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded text-xs font-medium text-left whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? 'bg-white/20 text-white font-semibold'
                        : 'text-blue-100 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}

              {activeDoc && (
                <button
                  type="button"
                  onClick={() => {
                    setFileMenuOpen(false);
                    setTimeout(() => exportToPdf(activeDoc), 150);
                  }}
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded text-xs font-medium text-left text-blue-100 hover:bg-white/10 hover:text-white whitespace-nowrap transition-colors cursor-pointer"
                >
                  <Printer className="w-4 h-4 shrink-0" />
                  <span>Cetak / PDF (Ctrl+P)</span>
                </button>
              )}
            </nav>
          </div>

          <div className="hidden md:block pt-4 border-t border-white/15 text-[11px] text-blue-100/80 leading-relaxed">
            Seluruh dokumen tersimpan secara lokal di IndexedDB peramban Anda atau langsung ke disk komputer.
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto p-6 md:p-8 bg-slate-50 dark:bg-slate-950">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                {section === 'baru' && 'Perpustakaan Templat & Dokumen Baru'}
                {section === 'buka' && 'Dokumen Terbaru'}
                {section === 'simpan_ekspor' && 'Simpan, Disk Komputer & Ekspor'}
                {section === 'impor' && 'Impor Berkas & Cadangan ZIP'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {section === 'baru' &&
                  'Pilih templat bawaan atau kelola templat kustom sesuai kategori.'}
                {section === 'buka' &&
                  'Kelola, ubah nama, atau buka dokumen yang tersimpan secara lokal.'}
                {section === 'simpan_ekspor' &&
                  'Simpan ke IndexedDB, tulis langsung ke disk komputer, atau ekspor ke berbagai format.'}
                {section === 'impor' &&
                  'Buka berkas .docx, .txt, .html, .md atau pulihkan arsip cadangan .zip.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setFileMenuOpen(false)}
              aria-label="Tutup Menu File"
              className="p-2 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* SECTION: BARU (TEMPLATE LIBRARY) */}
          {section === 'baru' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {TEMPLATE_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setTplCategory(cat)}
                      className={`px-3 py-1 rounded text-xs font-medium cursor-pointer transition-colors ${
                        tplCategory === cat
                          ? 'bg-[#1e40af] text-white'
                          : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-blue-500'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                {activeDoc && (
                  <button
                    type="button"
                    onClick={() => {
                      setNewTplName(activeDoc.title);
                      setShowSaveTplForm((v) => !v);
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-emerald-700 text-white text-xs font-medium hover:bg-emerald-800 cursor-pointer"
                  >
                    <BookmarkPlus className="w-3.5 h-3.5" />
                    <span>Simpan Dokumen Aktif sebagai Templat</span>
                  </button>
                )}
              </div>

              {showSaveTplForm && activeDoc && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void saveActiveDocAsTemplate(newTplName, newTplCat, newTplDesc).then(() => {
                      setShowSaveTplForm(false);
                      setNewTplName('');
                      setNewTplDesc('');
                    });
                  }}
                  className="p-4 rounded-lg bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-800 space-y-3 text-xs"
                >
                  <div className="font-semibold">Simpan sebagai Templat Kustom</div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      required
                      value={newTplName}
                      onChange={(e) => setNewTplName(e.target.value)}
                      placeholder="Nama templat..."
                      className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                    <select
                      value={newTplCat}
                      onChange={(e) =>
                        setNewTplCat(e.target.value as Exclude<TemplateCategory, 'Semua'>)
                      }
                      className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      {TEMPLATE_CATEGORIES.filter((c) => c !== 'Semua').map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={newTplDesc}
                      onChange={(e) => setNewTplDesc(e.target.value)}
                      placeholder="Deskripsi singkat..."
                      className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowSaveTplForm(false)}
                      className="px-3 py-1 rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="px-3 py-1 rounded bg-emerald-700 text-white font-medium cursor-pointer"
                    >
                      Simpan Templat
                    </button>
                  </div>
                </form>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {visibleTemplates.map((tpl) => (
                  <div
                    key={tpl.id}
                    className="p-5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-600 dark:hover:border-blue-500 transition-colors flex flex-col justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => void createDocument(tpl.id)}
                      className="text-left cursor-pointer group"
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 group-hover:text-blue-700 dark:group-hover:text-blue-400">
                          {tpl.name}
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          {tpl.isCustom ? `Kustom · ${tpl.category}` : tpl.category}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        {tpl.description}
                      </p>
                    </button>
                    {tpl.isCustom && (
                      <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-slate-800">
                        <button
                          type="button"
                          onClick={() => void removeCustomTemplate(tpl.id)}
                          className="flex items-center gap-1 text-[11px] text-red-600 hover:underline cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Hapus Templat</span>
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SECTION: BUKA & TERBARU */}
          {section === 'buka' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari judul dokumen tersimpan..."
                    className="w-full pl-9 pr-3 py-2 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => void handleOpenDiskDocx()}
                  className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-blue-600 cursor-pointer"
                >
                  <FolderOpen className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
                  <span>Buka .docx dari Disk Komputer</span>
                </button>
              </div>

              {filteredDocs.length === 0 ? (
                <div className="p-8 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
                  <p className="text-sm text-slate-600 dark:text-slate-400 mb-3">
                    Tidak ada dokumen yang cocok dengan pencarian Anda.
                  </p>
                  <button
                    type="button"
                    onClick={() => void createDocument('kosong')}
                    className="px-4 py-2 text-xs font-medium rounded bg-[#1e40af] text-white hover:bg-blue-800 cursor-pointer"
                  >
                    Buat Dokumen Baru
                  </button>
                </div>
              ) : (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg divide-y divide-slate-200 dark:divide-slate-800">
                  {filteredDocs.map((doc) => {
                    const isCurrent = doc.id === activeDocId;
                    const isEditing = editingId === doc.id;
                    return (
                      <div
                        key={doc.id}
                        className="p-3.5 flex items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <div className="min-w-0 flex-1">
                          {isEditing ? (
                            <form
                              onSubmit={(e) => {
                                e.preventDefault();
                                void renameDocument(doc.id, editingTitle);
                                setEditingId(null);
                              }}
                              className="flex items-center gap-2"
                            >
                              <input
                                type="text"
                                value={editingTitle}
                                onChange={(e) => setEditingTitle(e.target.value)}
                                autoFocus
                                className="px-2 py-1 text-xs rounded border border-blue-600 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 w-64 focus:outline-none"
                              />
                              <button
                                type="submit"
                                className="p-1 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950 rounded cursor-pointer"
                                title="Simpan nama"
                              >
                                <Check className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingId(null)}
                                className="p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded cursor-pointer"
                                title="Batal"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </form>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openDocument(doc.id)}
                              className="text-left w-full group cursor-pointer"
                            >
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-medium text-slate-900 dark:text-slate-100 group-hover:text-blue-700 dark:group-hover:text-blue-400 truncate">
                                  {doc.title}
                                </span>
                                {isCurrent && (
                                  <span className="text-[11px] text-blue-700 dark:text-blue-400 font-medium shrink-0">
                                    · Sedang dibuka
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                                <span>Diubah {formatDate(doc.updatedAt)}</span>
                                <span aria-hidden="true">·</span>
                                <span>{doc.wordCount.toLocaleString('id-ID')} kata</span>
                                <span aria-hidden="true">·</span>
                                <span>{doc.pageSetup.size}</span>
                              </div>
                            </button>
                          )}
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => openDocument(doc.id)}
                            className="px-3 py-1.5 text-xs font-medium rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-blue-50 hover:text-blue-700 dark:hover:bg-blue-950 dark:hover:text-blue-300 transition-colors cursor-pointer"
                          >
                            Buka
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(doc.id);
                              setEditingTitle(doc.title);
                            }}
                            title="Ubah nama dokumen"
                            className="p-1.5 rounded text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void deleteDocument(doc.id)}
                            title="Hapus dokumen"
                            className="p-1.5 rounded text-slate-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* SECTION: SIMPAN & EKSPOR */}
          {section === 'simpan_ekspor' && activeDoc && (
            <div className="space-y-6">
              <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-semibold">Simpan Dokumen</h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Dokumen aktif: {activeDoc.title}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleSaveDiskDocx()}
                      className="flex items-center gap-2 px-3.5 py-2 rounded text-xs font-medium border border-blue-600 text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/50 cursor-pointer"
                    >
                      <HardDriveDownload className="w-3.5 h-3.5" />
                      <span>Simpan .docx ke Disk Komputer</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void saveDocumentNow(activeDoc.id).then(() =>
                          showToast('success', 'Dokumen tersimpan.'),
                        )
                      }
                      className="flex items-center gap-2 px-4 py-2 rounded text-xs font-medium bg-[#1e40af] text-white hover:bg-blue-800 cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Simpan ke Browser</span>
                    </button>
                  </div>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void duplicateAsDocument(activeDoc.id, saveAsTitle);
                  }}
                  className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
                >
                  <input
                    type="text"
                    value={saveAsTitle}
                    onChange={(e) => setSaveAsTitle(e.target.value)}
                    placeholder="Judul salinan baru..."
                    className="flex-1 px-3 py-2 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-medium rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer whitespace-nowrap"
                  >
                    Simpan Sebagai Salinan
                  </button>
                </form>
              </div>

              <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
                <h4 className="text-sm font-semibold mb-3">Ekspor Dokumen</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <button
                    type="button"
                    disabled={exportingDocx}
                    onClick={() => void handleExportDocx()}
                    className="p-3.5 text-left rounded border border-slate-200 dark:border-slate-800 hover:border-blue-600 dark:hover:border-blue-500 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <div className="flex items-center gap-2 text-xs font-semibold text-blue-700 dark:text-blue-400">
                      <FileSpreadsheet className="w-4 h-4" />
                      <span>
                        {exportingDocx ? 'Menyiapkan .docx...' : 'Microsoft Word (.docx)'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                      Lengkap dengan gaya, tabel, gambar, header/footer, daftar isi &amp; footnote.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setFileMenuOpen(false);
                      setTimeout(() => exportToPdf(activeDoc), 150);
                    }}
                    className="p-3.5 text-left rounded border border-slate-200 dark:border-slate-800 hover:border-blue-600 dark:hover:border-blue-500 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2 text-xs font-semibold text-red-700 dark:text-red-400">
                      <Printer className="w-4 h-4" />
                      <span>Dokumen PDF (.pdf)</span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                      Ukuran kertas, margin, dan pemisah halaman konsisten siap cetak.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      exportToHtml(activeDoc);
                      showToast('success', 'Dokumen diekspor ke .html');
                    }}
                    className="p-3.5 text-left rounded border border-slate-200 dark:border-slate-800 hover:border-blue-600 dark:hover:border-blue-500 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
                      <FileCode className="w-4 h-4" />
                      <span>Halaman Web (.html)</span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                      Berkas HTML mandiri yang dapat dibuka di semua peramban.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      exportToMarkdown(activeDoc);
                      showToast('success', 'Dokumen diekspor ke .md');
                    }}
                    className="p-3.5 text-left rounded border border-slate-200 dark:border-slate-800 hover:border-blue-600 dark:hover:border-blue-500 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
                      <FileText className="w-4 h-4" />
                      <span>Markdown (.md)</span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                      Format teks terstruktur ringan untuk dokumentasi teknis.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      exportToTxt(activeDoc);
                      showToast('success', 'Dokumen diekspor ke .txt');
                    }}
                    className="p-3.5 text-left rounded border border-slate-200 dark:border-slate-800 hover:border-blue-600 dark:hover:border-blue-500 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
                      <FileText className="w-4 h-4" />
                      <span>Teks Polos (.txt)</span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                      Isi teks murni tanpa format gaya atau gambar.
                    </p>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* SECTION: IMPOR & BACKUP ZIP */}
          {section === 'impor' && (
            <div className="space-y-6">
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  void handleImportFiles(e.dataTransfer.files);
                }}
                className="p-8 bg-white dark:bg-slate-900 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-lg text-center"
              >
                <Upload className="w-8 h-8 text-blue-600 dark:text-blue-400 mx-auto mb-3" />
                <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1">
                  {importing
                    ? 'Memproses berkas secara lokal...'
                    : 'Seret dan lepas berkas dokumen ke sini'}
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                  Mendukung .docx (Microsoft Word), .txt, .html, dan .md. Diproses 100% lokal di browser.
                </p>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".docx,.txt,.html,.htm,.md,.markdown"
                  onChange={(e) => {
                    void handleImportFiles(e.target.files);
                    e.target.value = '';
                  }}
                  className="hidden"
                />

                <button
                  type="button"
                  disabled={importing}
                  onClick={() => fileInputRef.current?.click()}
                  className="px-4 py-2 text-xs font-medium rounded bg-[#1e40af] text-white hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
                >
                  Pilih Berkas Dokumen
                </button>
              </div>

              <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h4 className="text-sm font-semibold">Cadangan &amp; Pemulihan Seluruh Data (.zip)</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Ekspor semua dokumen dan templat kustom ke satu arsip ZIP, atau pulihkan dari cadangan sebelumnya.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      void exportBackupZip(documents, customTemplates).then(() =>
                        showToast('success', 'Cadangan ZIP berhasil diunduh.'),
                      )
                    }
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded bg-[#1e40af] text-white text-xs font-medium hover:bg-blue-800 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Cadangkan Semua (.zip)</span>
                  </button>
                  <input
                    ref={zipInputRef}
                    type="file"
                    accept=".zip"
                    onChange={(e) => {
                      void handleRestoreZip(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => zipInputRef.current?.click()}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <ArchiveRestore className="w-3.5 h-3.5" />
                    <span>Pulihkan (.zip)</span>
                  </button>
                </div>
              </div>

              {importError && (
                <div className="p-3.5 rounded-md bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
                  {importError}
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

import { create } from 'zustand';
import {
  deleteDocumentById,
  getAllDocuments,
  saveDocument,
} from '../lib/db';
import { getTemplateById } from '../lib/templates';
import {
  DEFAULT_STYLES,
  resolvePageMargins,
  type CustomStyleId,
  type EditorSettings,
  type HeaderFooterConfig,
  type LokalDocument,
  type PageSetup,
  type RibbonTab,
  type SaveStatus,
  type StyleDefinition,
  type TemplateId,
} from '../types/document';

const SETTINGS_STORAGE_KEY = 'lokaldoc_settings_v1';
const SESSION_TABS_KEY = 'lokaldoc_open_tabs_v1';
const CUSTOM_STYLES_KEY = 'lokaldoc_custom_styles_v1';

const DEFAULT_SETTINGS: EditorSettings = {
  theme: 'light',
  zoom: 100,
  showRuler: true,
  focusMode: false,
};

function loadSettings(): EditorSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<EditorSettings>;
    return {
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
      zoom: typeof parsed.zoom === 'number' ? Math.min(200, Math.max(50, parsed.zoom)) : 100,
      showRuler: typeof parsed.showRuler === 'boolean' ? parsed.showRuler : true,
      focusMode: false,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function persistSettings(settings: EditorSettings) {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

function loadCustomStyles(): Record<CustomStyleId, StyleDefinition> {
  try {
    const raw = localStorage.getItem(CUSTOM_STYLES_KEY);
    if (!raw) return DEFAULT_STYLES;
    const parsed = JSON.parse(raw) as Partial<Record<CustomStyleId, Partial<StyleDefinition>>>;
    const merged = { ...DEFAULT_STYLES };
    (Object.keys(DEFAULT_STYLES) as CustomStyleId[]).forEach((key) => {
      if (parsed[key]) {
        merged[key] = { ...DEFAULT_STYLES[key], ...parsed[key], id: key };
      }
    });
    return merged;
  } catch {
    return DEFAULT_STYLES;
  }
}

function persistCustomStyles(styles: Record<CustomStyleId, StyleDefinition>) {
  try {
    localStorage.setItem(CUSTOM_STYLES_KEY, JSON.stringify(styles));
  } catch {
    // ignore
  }
}

function persistTabs(openTabIds: string[], activeDocId: string | null) {
  try {
    localStorage.setItem(
      SESSION_TABS_KEY,
      JSON.stringify({ openTabIds, activeDocId }),
    );
  } catch {
    // ignore
  }
}

function normalizeDocument(doc: LokalDocument): LokalDocument {
  return {
    ...doc,
    pageSetup: {
      size: doc.pageSetup?.size ?? 'A4',
      orientation: doc.pageSetup?.orientation ?? 'portrait',
      margins: doc.pageSetup?.margins ?? 'normal',
      customMargins: doc.pageSetup?.customMargins,
    },
    headerFooter: {
      enabled: doc.headerFooter?.enabled ?? false,
      differentFirstPage: doc.headerFooter?.differentFirstPage ?? false,
      firstPageHeaderText: doc.headerFooter?.firstPageHeaderText ?? '',
      firstPageFooterText: doc.headerFooter?.firstPageFooterText ?? '',
      headerText: doc.headerFooter?.headerText ?? '',
      footerText: doc.headerFooter?.footerText ?? '',
      showPageNumbers: doc.headerFooter?.showPageNumbers ?? true,
    },
  };
}

export function countWordsFromHtml(html: string): { words: number; chars: number } {
  const plain = html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const words = plain ? plain.split(' ').length : 0;
  return { words, chars: plain.length };
}

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `doc_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export interface ToastMessage {
  id: number;
  type: 'info' | 'success' | 'error';
  text: string;
}

interface DocStoreState {
  initialized: boolean;
  documents: LokalDocument[];
  openTabIds: string[];
  activeDocId: string | null;
  saveStatus: SaveStatus;
  saveError: string | null;
  settings: EditorSettings;
  customStyles: Record<CustomStyleId, StyleDefinition>;
  activeRibbonTab: RibbonTab;
  isFileMenuOpen: boolean;
  isFindReplaceOpen: boolean;
  isMathModalOpen: boolean;
  isSymbolModalOpen: boolean;
  isChartModalOpen: boolean;
  isStyleModalOpen: boolean;
  editingChartPos: number | null;
  editingMathPos: { pos: number; latex: string; displayMode: boolean } | null;
  toast: ToastMessage | null;

  initStore: () => Promise<void>;
  createDocument: (templateId?: TemplateId, customTitle?: string, customContent?: string) => Promise<LokalDocument>;
  openDocument: (id: string) => void;
  closeTab: (id: string) => void;
  setActiveDoc: (id: string) => void;
  updateDocumentContent: (id: string, content: string, wordCount?: number, charCount?: number) => void;
  renameDocument: (id: string, title: string) => Promise<void>;
  deleteDocument: (id: string) => Promise<void>;
  duplicateAsDocument: (id: string, newTitle: string) => Promise<LokalDocument | null>;
  updatePageSetup: (id: string, setup: Partial<PageSetup>) => Promise<void>;
  updateCustomMargins: (
    id: string,
    margins: Partial<{ topMm: number; rightMm: number; bottomMm: number; leftMm: number }>,
  ) => Promise<void>;
  updateHeaderFooter: (id: string, hf: Partial<HeaderFooterConfig>) => Promise<void>;
  saveDocumentNow: (id: string) => Promise<void>;
  setSaveStatus: (status: SaveStatus, error?: string | null) => void;

  updateSettings: (partial: Partial<EditorSettings>) => void;
  updateCustomStyle: (id: CustomStyleId, partial: Partial<StyleDefinition>) => void;
  resetCustomStyles: () => void;
  setActiveRibbonTab: (tab: RibbonTab) => void;
  setFileMenuOpen: (open: boolean) => void;
  setFindReplaceOpen: (open: boolean) => void;
  setMathModalOpen: (
    open: boolean,
    editing?: { pos: number; latex: string; displayMode: boolean } | null,
  ) => void;
  setSymbolModalOpen: (open: boolean) => void;
  setChartModalOpen: (open: boolean, editingPos?: number | null) => void;
  setStyleModalOpen: (open: boolean) => void;
  showToast: (type: ToastMessage['type'], text: string) => void;
  clearToast: () => void;
}

export const useDocStore = create<DocStoreState>((set, get) => ({
  initialized: false,
  documents: [],
  openTabIds: [],
  activeDocId: null,
  saveStatus: 'saved',
  saveError: null,
  settings: loadSettings(),
  customStyles: loadCustomStyles(),
  activeRibbonTab: 'beranda',
  isFileMenuOpen: false,
  isFindReplaceOpen: false,
  isMathModalOpen: false,
  isSymbolModalOpen: false,
  isChartModalOpen: false,
  isStyleModalOpen: false,
  editingChartPos: null,
  editingMathPos: null,
  toast: null,

  initStore: async () => {
    if (get().initialized) return;
    try {
      const rawDocs = await getAllDocuments();
      let docs = rawDocs.map(normalizeDocument);

      if (docs.length === 0) {
        const welcomeDoc: LokalDocument = {
          id: generateId(),
          title: 'Selamat Datang di LokalDoc',
          content: `
            <h1>Selamat Datang di LokalDoc</h1>
            <p><strong>LokalDoc</strong> adalah pengolah kata modern yang berjalan <strong>100% secara lokal dan luring (offline)</strong> langsung di peramban Anda. Seluruh dokumen disimpan otomatis ke penyimpanan lokal peramban (<em>IndexedDB</em>) tanpa koneksi internet, tanpa akun, dan tanpa server eksternal.</p>
            <h2>Fitur Utama yang Dapat Anda Gunakan</h2>
            <ul>
              <li><strong>Paginasi &amp; Tata Letak Nyata</strong>: Halaman otomatis terpecah sesuai ukuran kertas (A4, Letter, Legal), dilengkapi header &amp; footer yang dapat disunting langsung menggunakan token <code>{PAGE}</code> dan <code>{TOTAL}</code>.</li>
              <li><strong>Navigasi &amp; Referensi Ilmiah</strong>: Sisipkan Daftar Isi otomatis dari Heading 1–3, catatan kaki (<em>footnote</em>), catatan akhir (<em>endnote</em>), serta persamaan matematika KaTeX.</li>
              <li><strong>Tabel, Gambar, Bentuk &amp; Grafik</strong>: Gabung/pisah sel tabel, atur gaya tabel siap pakai, pangkas &amp; putar gambar, tambah bentuk/kotak teks, serta buat grafik Chart.js langsung dari data tabel.</li>
            </ul>
            <blockquote>Tips: Klik ganda area atas atau bawah halaman untuk menyunting header &amp; footer, atau gunakan penggaris di atas kertas untuk menggeser margin dan indentasi paragraf secara langsung.</blockquote>
          `,
          wordCount: 152,
          charCount: 1096,
          pageSetup: { size: 'A4', orientation: 'portrait', margins: 'normal' },
          headerFooter: {
            enabled: true,
            differentFirstPage: false,
            firstPageHeaderText: '',
            firstPageFooterText: '',
            headerText: 'LokalDoc · Dokumen Lokal',
            footerText: 'Halaman {PAGE} dari {TOTAL}',
            showPageNumbers: true,
          },
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
        await saveDocument(welcomeDoc);
        docs = [welcomeDoc];
      }

      let restoredTabs: string[] = [];
      let restoredActive: string | null = null;
      try {
        const rawSession = localStorage.getItem(SESSION_TABS_KEY);
        if (rawSession) {
          const parsed = JSON.parse(rawSession) as { openTabIds?: string[]; activeDocId?: string };
          const validIds = new Set(docs.map((d) => d.id));
          restoredTabs = (parsed.openTabIds || []).filter((id) => validIds.has(id));
          if (parsed.activeDocId && validIds.has(parsed.activeDocId)) {
            restoredActive = parsed.activeDocId;
          }
        }
      } catch {
        // ignore
      }

      if (restoredTabs.length === 0) {
        restoredTabs = [docs[0].id];
      }
      if (!restoredActive || !restoredTabs.includes(restoredActive)) {
        restoredActive = restoredTabs[0];
      }

      set({
        initialized: true,
        documents: docs,
        openTabIds: restoredTabs,
        activeDocId: restoredActive,
        saveStatus: 'saved',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal memuat penyimpanan lokal.';
      const fallback: LokalDocument = {
        id: generateId(),
        title: 'Dokumen Sementara',
        content: '<p></p>',
        wordCount: 0,
        charCount: 0,
        pageSetup: { size: 'A4', orientation: 'portrait', margins: 'normal' },
        headerFooter: {
          enabled: false,
          differentFirstPage: false,
          firstPageHeaderText: '',
          firstPageFooterText: '',
          headerText: '',
          footerText: 'Halaman {PAGE} dari {TOTAL}',
          showPageNumbers: true,
        },
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      set({
        initialized: true,
        documents: [fallback],
        openTabIds: [fallback.id],
        activeDocId: fallback.id,
        saveStatus: 'error',
        saveError: msg,
        toast: { id: Date.now(), type: 'error', text: msg },
      });
    }
  },

  createDocument: async (templateId: TemplateId = 'kosong', customTitle?: string, customContent?: string) => {
    const template = getTemplateById(templateId);
    const content = customContent ?? template.content;
    const stats = countWordsFromHtml(content);
    const now = Date.now();
    const doc: LokalDocument = {
      id: generateId(),
      title: customTitle ?? template.defaultTitle,
      content,
      wordCount: stats.words,
      charCount: stats.chars,
      pageSetup: { size: 'A4', orientation: 'portrait', margins: 'normal' },
      headerFooter: {
        enabled: false,
        differentFirstPage: false,
        firstPageHeaderText: '',
        firstPageFooterText: '',
        headerText: '',
        footerText: 'Halaman {PAGE} dari {TOTAL}',
        showPageNumbers: true,
      },
      createdAt: now,
      updatedAt: now,
    };

    const nextDocs = [doc, ...get().documents];
    const nextTabs = [...get().openTabIds, doc.id];
    set({
      documents: nextDocs,
      openTabIds: nextTabs,
      activeDocId: doc.id,
      isFileMenuOpen: false,
      saveStatus: 'saving',
    });
    persistTabs(nextTabs, doc.id);

    try {
      await saveDocument(doc);
      set({ saveStatus: 'saved', saveError: null });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menyimpan dokumen baru.';
      set({ saveStatus: 'error', saveError: msg });
      get().showToast('error', msg);
    }

    return doc;
  },

  openDocument: (id: string) => {
    const { openTabIds, documents } = get();
    if (!documents.some((d) => d.id === id)) return;
    const nextTabs = openTabIds.includes(id) ? openTabIds : [...openTabIds, id];
    set({ openTabIds: nextTabs, activeDocId: id, isFileMenuOpen: false });
    persistTabs(nextTabs, id);
  },

  closeTab: (id: string) => {
    const { openTabIds, activeDocId, documents } = get();
    if (openTabIds.length <= 1) {
      const other = documents.find((d) => d.id !== id);
      if (other) {
        set({ openTabIds: [other.id], activeDocId: other.id });
        persistTabs([other.id], other.id);
      } else {
        void get().createDocument('kosong');
      }
      return;
    }

    const idx = openTabIds.indexOf(id);
    const nextTabs = openTabIds.filter((tid) => tid !== id);
    let nextActive = activeDocId;
    if (activeDocId === id) {
      nextActive = nextTabs[Math.max(0, idx - 1)] ?? nextTabs[0] ?? null;
    }
    set({ openTabIds: nextTabs, activeDocId: nextActive });
    persistTabs(nextTabs, nextActive);
  },

  setActiveDoc: (id: string) => {
    set({ activeDocId: id });
    persistTabs(get().openTabIds, id);
  },

  updateDocumentContent: (id: string, content: string, wordCount?: number, charCount?: number) => {
    const stats =
      wordCount !== undefined && charCount !== undefined
        ? { words: wordCount, chars: charCount }
        : countWordsFromHtml(content);

    set((state) => ({
      saveStatus: 'unsaved',
      documents: state.documents.map((doc) =>
        doc.id === id
          ? {
              ...doc,
              content,
              wordCount: stats.words,
              charCount: stats.chars,
              updatedAt: Date.now(),
            }
          : doc,
      ),
    }));
  },

  renameDocument: async (id: string, title: string) => {
    const cleanTitle = title.trim() || 'Dokumen Tanpa Judul';
    let updatedDoc: LokalDocument | undefined;

    set((state) => ({
      documents: state.documents.map((doc) => {
        if (doc.id === id) {
          updatedDoc = { ...doc, title: cleanTitle, updatedAt: Date.now() };
          return updatedDoc;
        }
        return doc;
      }),
    }));

    if (updatedDoc) {
      try {
        await saveDocument(updatedDoc);
        set({ saveStatus: 'saved', saveError: null });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal menyimpan nama dokumen.';
        set({ saveStatus: 'error', saveError: msg });
        get().showToast('error', msg);
      }
    }
  },

  deleteDocument: async (id: string) => {
    try {
      await deleteDocumentById(id);
      const remaining = get().documents.filter((d) => d.id !== id);
      const nextTabs = get().openTabIds.filter((tid) => tid !== id);

      if (remaining.length === 0) {
        set({ documents: [], openTabIds: [], activeDocId: null });
        await get().createDocument('kosong');
        return;
      }

      const finalTabs = nextTabs.length > 0 ? nextTabs : [remaining[0].id];
      const nextActive =
        get().activeDocId === id || !get().activeDocId ? finalTabs[0] : get().activeDocId;

      set({
        documents: remaining,
        openTabIds: finalTabs,
        activeDocId: nextActive,
      });
      persistTabs(finalTabs, nextActive);
      get().showToast('info', 'Dokumen berhasil dihapus dari penyimpanan lokal.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menghapus dokumen.';
      get().showToast('error', msg);
    }
  },

  duplicateAsDocument: async (id: string, newTitle: string) => {
    const source = get().documents.find((d) => d.id === id);
    if (!source) return null;
    const now = Date.now();
    const copy: LokalDocument = {
      ...source,
      id: generateId(),
      title: newTitle.trim() || `${source.title} (Salinan)`,
      createdAt: now,
      updatedAt: now,
    };

    const nextDocs = [copy, ...get().documents];
    const nextTabs = [...get().openTabIds, copy.id];
    set({
      documents: nextDocs,
      openTabIds: nextTabs,
      activeDocId: copy.id,
      isFileMenuOpen: false,
      saveStatus: 'saving',
    });
    persistTabs(nextTabs, copy.id);

    try {
      await saveDocument(copy);
      set({ saveStatus: 'saved', saveError: null });
      get().showToast('success', `Dokumen disimpan sebagai "${copy.title}".`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menyimpan salinan dokumen.';
      set({ saveStatus: 'error', saveError: msg });
      get().showToast('error', msg);
    }
    return copy;
  },

  updatePageSetup: async (id: string, setup: Partial<PageSetup>) => {
    let updated: LokalDocument | undefined;
    set((state) => ({
      documents: state.documents.map((d) => {
        if (d.id === id) {
          updated = {
            ...d,
            pageSetup: { ...d.pageSetup, ...setup },
            updatedAt: Date.now(),
          };
          return updated;
        }
        return d;
      }),
    }));
    if (updated) {
      try {
        await saveDocument(updated);
        set({ saveStatus: 'saved', saveError: null });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal menyimpan tata letak halaman.';
        get().showToast('error', msg);
      }
    }
  },

  updateCustomMargins: async (id, margins) => {
    const current = get().documents.find((d) => d.id === id);
    if (!current) return;
    const base = resolvePageMargins(current.pageSetup);
    const nextMargins = {
      topMm: margins.topMm ?? base.topMm,
      rightMm: Math.max(5, Math.min(80, margins.rightMm ?? base.rightMm)),
      bottomMm: margins.bottomMm ?? base.bottomMm,
      leftMm: Math.max(5, Math.min(80, margins.leftMm ?? base.leftMm)),
    };
    await get().updatePageSetup(id, {
      margins: 'custom',
      customMargins: nextMargins,
    });
  },

  updateHeaderFooter: async (id: string, hf: Partial<HeaderFooterConfig>) => {
    let updated: LokalDocument | undefined;
    set((state) => ({
      documents: state.documents.map((d) => {
        if (d.id === id) {
          updated = {
            ...d,
            headerFooter: { ...d.headerFooter, ...hf },
            updatedAt: Date.now(),
          };
          return updated;
        }
        return d;
      }),
    }));
    if (updated) {
      try {
        await saveDocument(updated);
        set({ saveStatus: 'saved', saveError: null });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal menyimpan header & footer.';
        get().showToast('error', msg);
      }
    }
  },

  saveDocumentNow: async (id: string) => {
    const doc = get().documents.find((d) => d.id === id);
    if (!doc) return;
    set({ saveStatus: 'saving', saveError: null });
    try {
      await saveDocument(doc);
      set({ saveStatus: 'saved', saveError: null });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menyimpan dokumen.';
      set({ saveStatus: 'error', saveError: msg });
      get().showToast('error', msg);
    }
  },

  setSaveStatus: (status, error = null) => set({ saveStatus: status, saveError: error }),

  updateSettings: (partial) => {
    const next = { ...get().settings, ...partial };
    next.zoom = Math.min(200, Math.max(50, next.zoom));
    set({ settings: next });
    persistSettings(next);
  },

  updateCustomStyle: (id, partial) => {
    const current = get().customStyles;
    const next = {
      ...current,
      [id]: { ...current[id], ...partial, id },
    };
    set({ customStyles: next });
    persistCustomStyles(next);
  },

  resetCustomStyles: () => {
    set({ customStyles: DEFAULT_STYLES });
    persistCustomStyles(DEFAULT_STYLES);
  },

  setActiveRibbonTab: (tab) => set({ activeRibbonTab: tab, isFileMenuOpen: false }),
  setFileMenuOpen: (open) => set({ isFileMenuOpen: open }),
  setFindReplaceOpen: (open) => set({ isFindReplaceOpen: open }),
  setMathModalOpen: (open, editing = null) =>
    set({ isMathModalOpen: open, editingMathPos: editing }),
  setSymbolModalOpen: (open) => set({ isSymbolModalOpen: open }),
  setChartModalOpen: (open, editingPos = null) =>
    set({ isChartModalOpen: open, editingChartPos: editingPos }),
  setStyleModalOpen: (open) => set({ isStyleModalOpen: open }),

  showToast: (type, text) => {
    const id = Date.now();
    set({ toast: { id, type, text } });
    setTimeout(() => {
      if (get().toast?.id === id) {
        set({ toast: null });
      }
    }, 4500);
  },

  clearToast: () => set({ toast: null }),
}));

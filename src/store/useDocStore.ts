import { create } from 'zustand';
import {
  deleteCustomTemplate,
  deleteDocumentById,
  getAllCustomTemplates,
  getAllDocuments,
  getStorageQuotaStatus,
  saveCustomTemplate,
  saveDocument,
} from '../lib/db';
import { getTemplateById } from '../lib/templates';
import {
  DEFAULT_AUTOCORRECT_ENTRIES,
  DEFAULT_STYLES,
  FONT_FAMILIES,
  resolvePageMargins,
  type AutocorrectEntry,
  type CustomStyleId,
  type DocumentTemplate,
  type EditorSettings,
  type HeaderFooterConfig,
  type LokalDocument,
  type PageSetup,
  type RibbonTab,
  type SaveStatus,
  type StyleDefinition,
  type TemplateCategory,
} from '../types/document';

const SETTINGS_STORAGE_KEY = 'lokaldoc_settings_v1';
const SESSION_TABS_KEY = 'lokaldoc_open_tabs_v1';
const CUSTOM_STYLES_KEY = 'lokaldoc_custom_styles_v1';
const AUTOCORRECT_KEY = 'lokaldoc_autocorrect_v1';
const RECOVERY_KEY = 'lokaldoc_recovery_draft_v1';

export interface FormatPainterStyle {
  fontFamily: string | null;
  fontSize: string | null;
  color: string | null;
  highlight: string | null;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strike: boolean;
}

export interface RecoveryDraftSnapshot {
  docId: string;
  title: string;
  content: string;
  savedAt: number;
}

export interface StorageQuotaState {
  usageBytes: number;
  quotaBytes: number;
  percentUsed: number;
  nearLimit: boolean;
}

const DEFAULT_SETTINGS: EditorSettings = {
  theme: 'light',
  zoom: 100,
  showRuler: true,
  focusMode: false,
  presentationMode: false,
  typewriterMode: false,
  language: 'id',
  defaultFont: FONT_FAMILIES[0].value,
  autosaveIntervalSec: 2,
  rulerUnit: 'cm',
  autocorrectEnabled: true,
  smartQuotesEnabled: true,
  markdownShortcutsEnabled: true,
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
      presentationMode: false,
      typewriterMode: typeof parsed.typewriterMode === 'boolean' ? parsed.typewriterMode : false,
      language: parsed.language === 'en' ? 'en' : 'id',
      defaultFont:
        typeof parsed.defaultFont === 'string' && parsed.defaultFont
          ? parsed.defaultFont
          : DEFAULT_SETTINGS.defaultFont,
      autosaveIntervalSec:
        typeof parsed.autosaveIntervalSec === 'number' &&
        [1, 2, 5, 10].includes(parsed.autosaveIntervalSec)
          ? parsed.autosaveIntervalSec
          : 2,
      rulerUnit: parsed.rulerUnit === 'in' ? 'in' : 'cm',
      autocorrectEnabled:
        typeof parsed.autocorrectEnabled === 'boolean' ? parsed.autocorrectEnabled : true,
      smartQuotesEnabled:
        typeof parsed.smartQuotesEnabled === 'boolean' ? parsed.smartQuotesEnabled : true,
      markdownShortcutsEnabled:
        typeof parsed.markdownShortcutsEnabled === 'boolean'
          ? parsed.markdownShortcutsEnabled
          : true,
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

function loadAutocorrect(): AutocorrectEntry[] {
  try {
    const raw = localStorage.getItem(AUTOCORRECT_KEY);
    if (!raw) return DEFAULT_AUTOCORRECT_ENTRIES;
    const parsed = JSON.parse(raw) as AutocorrectEntry[];
    return Array.isArray(parsed) ? parsed : DEFAULT_AUTOCORRECT_ENTRIES;
  } catch {
    return DEFAULT_AUTOCORRECT_ENTRIES;
  }
}

function persistAutocorrect(entries: AutocorrectEntry[]) {
  try {
    localStorage.setItem(AUTOCORRECT_KEY, JSON.stringify(entries));
  } catch {
    // ignore
  }
}

export function writeRecoverySnapshot(snapshot: RecoveryDraftSnapshot | null) {
  try {
    if (!snapshot) {
      localStorage.removeItem(RECOVERY_KEY);
    } else {
      localStorage.setItem(RECOVERY_KEY, JSON.stringify(snapshot));
    }
  } catch {
    // ignore
  }
}

function readRecoverySnapshot(): RecoveryDraftSnapshot | null {
  try {
    const raw = localStorage.getItem(RECOVERY_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as RecoveryDraftSnapshot;
    if (parsed && typeof parsed.docId === 'string' && typeof parsed.content === 'string') {
      return parsed;
    }
    return null;
  } catch {
    return null;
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
  customTemplates: DocumentTemplate[];
  openTabIds: string[];
  activeDocId: string | null;
  saveStatus: SaveStatus;
  saveError: string | null;
  settings: EditorSettings;
  customStyles: Record<CustomStyleId, StyleDefinition>;
  autocorrectEntries: AutocorrectEntry[];
  formatPainterStyle: FormatPainterStyle | null;
  recoveryDraft: RecoveryDraftSnapshot | null;
  storageQuota: StorageQuotaState;
  activeRibbonTab: RibbonTab;

  isFileMenuOpen: boolean;
  isFindReplaceOpen: boolean;
  isMathModalOpen: boolean;
  isSymbolModalOpen: boolean;
  isChartModalOpen: boolean;
  isStyleModalOpen: boolean;
  isCommandPaletteOpen: boolean;
  isMailMergeOpen: boolean;
  isSettingsOpen: boolean;
  isStatsModalOpen: boolean;
  editingChartPos: number | null;
  editingMathPos: { pos: number; latex: string; displayMode: boolean } | null;
  toast: ToastMessage | null;

  initStore: () => Promise<void>;
  refreshStorageQuota: () => Promise<void>;
  createDocument: (
    templateId?: string,
    customTitle?: string,
    customContent?: string,
  ) => Promise<LokalDocument>;
  openDocument: (id: string) => void;
  closeTab: (id: string) => void;
  setActiveDoc: (id: string) => void;
  updateDocumentContent: (
    id: string,
    content: string,
    wordCount?: number,
    charCount?: number,
  ) => void;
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

  saveActiveDocAsTemplate: (
    name: string,
    category: Exclude<TemplateCategory, 'Semua'>,
    description: string,
  ) => Promise<DocumentTemplate | null>;
  removeCustomTemplate: (id: string) => Promise<void>;
  restoreFromBackupData: (
    docs: LokalDocument[],
    templates: DocumentTemplate[],
  ) => Promise<{ importedDocs: number; importedTemplates: number }>;

  applyRecoveryDraft: () => Promise<void>;
  dismissRecoveryDraft: () => void;

  updateSettings: (partial: Partial<EditorSettings>) => void;
  updateCustomStyle: (id: CustomStyleId, partial: Partial<StyleDefinition>) => void;
  resetCustomStyles: () => void;
  setAutocorrectEntries: (entries: AutocorrectEntry[]) => void;
  resetAutocorrectEntries: () => void;
  setFormatPainterStyle: (style: FormatPainterStyle | null) => void;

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
  setCommandPaletteOpen: (open: boolean) => void;
  setMailMergeOpen: (open: boolean) => void;
  setSettingsOpen: (open: boolean) => void;
  setStatsModalOpen: (open: boolean) => void;

  showToast: (type: ToastMessage['type'], text: string) => void;
  clearToast: () => void;
}

export const useDocStore = create<DocStoreState>((set, get) => ({
  initialized: false,
  documents: [],
  customTemplates: [],
  openTabIds: [],
  activeDocId: null,
  saveStatus: 'saved',
  saveError: null,
  settings: loadSettings(),
  customStyles: loadCustomStyles(),
  autocorrectEntries: loadAutocorrect(),
  formatPainterStyle: null,
  recoveryDraft: null,
  storageQuota: { usageBytes: 0, quotaBytes: 0, percentUsed: 0, nearLimit: false },
  activeRibbonTab: 'beranda',

  isFileMenuOpen: false,
  isFindReplaceOpen: false,
  isMathModalOpen: false,
  isSymbolModalOpen: false,
  isChartModalOpen: false,
  isStyleModalOpen: false,
  isCommandPaletteOpen: false,
  isMailMergeOpen: false,
  isSettingsOpen: false,
  isStatsModalOpen: false,
  editingChartPos: null,
  editingMathPos: null,
  toast: null,

  initStore: async () => {
    if (get().initialized) return;
    try {
      const [rawDocs, customTemplates, quota] = await Promise.all([
        getAllDocuments(),
        getAllCustomTemplates(),
        getStorageQuotaStatus(),
      ]);
      let docs = rawDocs.map(normalizeDocument);

      if (docs.length === 0) {
        const welcomeDoc: LokalDocument = {
          id: generateId(),
          title: 'Selamat Datang di LokalDoc',
          content: `
            <h1>Selamat Datang di LokalDoc</h1>
            <p><strong>LokalDoc</strong> adalah pengolah kata modern yang berjalan <strong>100% secara lokal dan luring (offline)</strong> langsung di peramban Anda. Seluruh dokumen disimpan otomatis ke penyimpanan lokal peramban (<em>IndexedDB</em>) tanpa koneksi internet, tanpa akun, dan tanpa server eksternal.</p>
            <h2>Fitur Produktivitas &amp; Tata Letak</h2>
            <ul>
              <li><strong>Paginasi &amp; Tata Letak Nyata</strong>: Halaman otomatis terpecah sesuai ukuran kertas (A4, Letter, Legal), dilengkapi header &amp; footer yang dapat disunting langsung menggunakan token <code>{PAGE}</code> dan <code>{TOTAL}</code>.</li>
              <li><strong>Mail Merge &amp; Perpustakaan Templat</strong>: Impor data CSV/Excel untuk menghasilkan dokumen massal (ZIP .docx atau cetak PDF gabungan), serta simpan dokumen Anda sebagai templat kustom.</li>
              <li><strong>Palet Perintah (Ctrl+K) &amp; Koreksi Otomatis</strong>: Akses cepat seluruh perintah, ekspansi singkatan (mis. <code>tks</code> → Terima kasih), kutipan pintar, dan pelukis format (<em>Format Painter</em>).</li>
            </ul>
            <blockquote>Tips: Tekan <strong>Ctrl+K</strong> untuk membuka Palet Perintah kapan saja, atau klik ganda area atas/bawah kertas untuk menyunting header &amp; footer secara langsung.</blockquote>
          `,
          wordCount: 168,
          charCount: 1210,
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

      // Check crash recovery snapshot: only surface if snapshot differs from stored doc content
      let pendingRecovery: RecoveryDraftSnapshot | null = null;
      const snap = readRecoverySnapshot();
      if (snap) {
        const matchingDoc = docs.find((d) => d.id === snap.docId);
        if (matchingDoc && matchingDoc.content !== snap.content) {
          pendingRecovery = snap;
        } else {
          writeRecoverySnapshot(null);
        }
      }

      set({
        initialized: true,
        documents: docs,
        customTemplates,
        openTabIds: restoredTabs,
        activeDocId: restoredActive,
        saveStatus: 'saved',
        recoveryDraft: pendingRecovery,
        storageQuota: quota,
      });

      if (quota.nearLimit) {
        get().showToast(
          'error',
          `Penyimpanan lokal terpakai ${quota.percentUsed}%. Ekspor cadangan ZIP atau hapus dokumen lama.`,
        );
      }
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

  refreshStorageQuota: async () => {
    const quota = await getStorageQuotaStatus();
    set({ storageQuota: quota });
  },

  createDocument: async (templateId = 'kosong', customTitle?: string, customContent?: string) => {
    const customTpl = get().customTemplates.find((t) => t.id === templateId);
    const template = customTpl ?? getTemplateById(templateId);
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
      void get().refreshStorageQuota();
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

    const existing = get().documents.find((d) => d.id === id);
    if (existing) {
      writeRecoverySnapshot({
        docId: id,
        title: existing.title,
        content,
        savedAt: Date.now(),
      });
    }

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
      void get().refreshStorageQuota();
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
      void get().refreshStorageQuota();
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
      writeRecoverySnapshot(null);
      set({ saveStatus: 'saved', saveError: null });
      void get().refreshStorageQuota();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menyimpan dokumen.';
      set({ saveStatus: 'error', saveError: msg });
      get().showToast('error', msg);
    }
  },

  setSaveStatus: (status, error = null) => set({ saveStatus: status, saveError: error }),

  saveActiveDocAsTemplate: async (name, category, description) => {
    const doc = get().documents.find((d) => d.id === get().activeDocId);
    if (!doc) return null;
    const tpl: DocumentTemplate = {
      id: `tpl_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name: name.trim() || doc.title,
      category,
      description: description.trim() || `Templat kustom dari "${doc.title}"`,
      defaultTitle: name.trim() || doc.title,
      content: doc.content,
      isCustom: true,
      createdAt: Date.now(),
    };
    await saveCustomTemplate(tpl);
    set((state) => ({
      customTemplates: [tpl, ...state.customTemplates],
    }));
    get().showToast('success', `Templat "${tpl.name}" disimpan ke perpustakaan.`);
    return tpl;
  },

  removeCustomTemplate: async (id) => {
    await deleteCustomTemplate(id);
    set((state) => ({
      customTemplates: state.customTemplates.filter((t) => t.id !== id),
    }));
    get().showToast('info', 'Templat kustom dihapus.');
  },

  restoreFromBackupData: async (incomingDocs, incomingTemplates) => {
    let importedDocs = 0;
    let importedTemplates = 0;
    const existingDocsMap = new Map(get().documents.map((d) => [d.id, d]));

    for (const raw of incomingDocs) {
      const normalized = normalizeDocument(raw);
      await saveDocument(normalized);
      existingDocsMap.set(normalized.id, normalized);
      importedDocs++;
    }

    const existingTplMap = new Map(get().customTemplates.map((t) => [t.id, t]));
    for (const tpl of incomingTemplates) {
      await saveCustomTemplate({ ...tpl, isCustom: true });
      existingTplMap.set(tpl.id, { ...tpl, isCustom: true });
      importedTemplates++;
    }

    const nextDocs = Array.from(existingDocsMap.values()).sort(
      (a, b) => b.updatedAt - a.updatedAt,
    );
    const nextTemplates = Array.from(existingTplMap.values()).sort(
      (a, b) => (b.createdAt || 0) - (a.createdAt || 0),
    );

    const activeId = get().activeDocId || nextDocs[0]?.id || null;
    const nextTabs = get().openTabIds.length > 0 ? get().openTabIds : activeId ? [activeId] : [];
    set({
      documents: nextDocs,
      customTemplates: nextTemplates,
      openTabIds: nextTabs,
      activeDocId: activeId,
    });
    void get().refreshStorageQuota();
    return { importedDocs, importedTemplates };
  },

  applyRecoveryDraft: async () => {
    const snap = get().recoveryDraft;
    if (!snap) return;
    const stats = countWordsFromHtml(snap.content);
    let updated: LokalDocument | undefined;
    set((state) => ({
      recoveryDraft: null,
      activeDocId: snap.docId,
      openTabIds: state.openTabIds.includes(snap.docId)
        ? state.openTabIds
        : [...state.openTabIds, snap.docId],
      documents: state.documents.map((d) => {
        if (d.id === snap.docId) {
          updated = {
            ...d,
            content: snap.content,
            wordCount: stats.words,
            charCount: stats.chars,
            updatedAt: Date.now(),
          };
          return updated;
        }
        return d;
      }),
    }));
    writeRecoverySnapshot(null);
    if (updated) {
      await saveDocument(updated);
      get().showToast('success', 'Draf pemulihan otomatis berhasil diterapkan.');
    }
  },

  dismissRecoveryDraft: () => {
    writeRecoverySnapshot(null);
    set({ recoveryDraft: null });
  },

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

  setAutocorrectEntries: (entries) => {
    set({ autocorrectEntries: entries });
    persistAutocorrect(entries);
  },

  resetAutocorrectEntries: () => {
    set({ autocorrectEntries: DEFAULT_AUTOCORRECT_ENTRIES });
    persistAutocorrect(DEFAULT_AUTOCORRECT_ENTRIES);
  },

  setFormatPainterStyle: (style) => set({ formatPainterStyle: style }),

  setActiveRibbonTab: (tab) => set({ activeRibbonTab: tab, isFileMenuOpen: false }),
  setFileMenuOpen: (open) => set({ isFileMenuOpen: open }),
  setFindReplaceOpen: (open) => set({ isFindReplaceOpen: open }),
  setMathModalOpen: (open, editing = null) =>
    set({ isMathModalOpen: open, editingMathPos: editing }),
  setSymbolModalOpen: (open) => set({ isSymbolModalOpen: open }),
  setChartModalOpen: (open, editingPos = null) =>
    set({ isChartModalOpen: open, editingChartPos: editingPos }),
  setStyleModalOpen: (open) => set({ isStyleModalOpen: open }),
  setCommandPaletteOpen: (open) => set({ isCommandPaletteOpen: open }),
  setMailMergeOpen: (open) => set({ isMailMergeOpen: open }),
  setSettingsOpen: (open) => set({ isSettingsOpen: open }),
  setStatsModalOpen: (open) => set({ isStatsModalOpen: open }),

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

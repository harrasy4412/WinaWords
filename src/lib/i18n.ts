import type { UILanguage } from '../types/document';

export interface UILabels {
  appName: string;
  autoSaved: string;
  saving: string;
  unsaved: string;
  saveError: string;
  saveNow: string;
  undo: string;
  redo: string;
  focusMode: string;
  exitFocusMode: string;
  presentationMode: string;
  typewriterMode: string;
  commandPalette: string;
  settings: string;
  openFromDisk: string;
  saveToDisk: string;
  tabs: {
    file: string;
    home: string;
    insert: string;
    layout: string;
    review: string;
    view: string;
  };
  statusBar: {
    pageOf: (current: number, total: number) => string;
    words: (count: number) => string;
    chars: (count: number) => string;
    languageName: string;
    focus: string;
  };
}

const ID_LABELS: UILabels = {
  appName: 'LokalDoc',
  autoSaved: 'Tersimpan otomatis',
  saving: 'Menyimpan...',
  unsaved: 'Belum disimpan',
  saveError: 'Gagal menyimpan',
  saveNow: 'Simpan sekarang (Ctrl+S)',
  undo: 'Urungkan (Ctrl+Z)',
  redo: 'Ulangi (Ctrl+Y)',
  focusMode: 'Mode Fokus',
  exitFocusMode: 'Keluar Mode Fokus (Esc)',
  presentationMode: 'Mode Baca',
  typewriterMode: 'Gulir Mesin Tik',
  commandPalette: 'Palet Perintah (Ctrl+K)',
  settings: 'Pengaturan',
  openFromDisk: 'Buka .docx dari Disk',
  saveToDisk: 'Simpan .docx ke Disk',
  tabs: {
    file: 'File',
    home: 'Beranda',
    insert: 'Sisipkan',
    layout: 'Tata Letak',
    review: 'Tinjau',
    view: 'Tampilan',
  },
  statusBar: {
    pageOf: (c, t) => `Halaman ${c} dari ${t}`,
    words: (n) => `${n.toLocaleString('id-ID')} kata`,
    chars: (n) => `${n.toLocaleString('id-ID')} karakter`,
    languageName: 'Bahasa Indonesia',
    focus: 'Fokus',
  },
};

const EN_LABELS: UILabels = {
  appName: 'LokalDoc',
  autoSaved: 'Auto-saved',
  saving: 'Saving...',
  unsaved: 'Unsaved changes',
  saveError: 'Save failed',
  saveNow: 'Save now (Ctrl+S)',
  undo: 'Undo (Ctrl+Z)',
  redo: 'Redo (Ctrl+Y)',
  focusMode: 'Focus Mode',
  exitFocusMode: 'Exit Focus Mode (Esc)',
  presentationMode: 'Reading Mode',
  typewriterMode: 'Typewriter Scroll',
  commandPalette: 'Command Palette (Ctrl+K)',
  settings: 'Settings',
  openFromDisk: 'Open .docx from Disk',
  saveToDisk: 'Save .docx to Disk',
  tabs: {
    file: 'File',
    home: 'Home',
    insert: 'Insert',
    layout: 'Layout',
    review: 'Review',
    view: 'View',
  },
  statusBar: {
    pageOf: (c, t) => `Page ${c} of ${t}`,
    words: (n) => `${n.toLocaleString('en-US')} words`,
    chars: (n) => `${n.toLocaleString('en-US')} chars`,
    languageName: 'English',
    focus: 'Focus',
  },
};

export function getUILabels(lang: UILanguage): UILabels {
  return lang === 'en' ? EN_LABELS : ID_LABELS;
}

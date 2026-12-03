export type PageSize = 'A4' | 'Letter' | 'Legal';
export type PageOrientation = 'portrait' | 'landscape';
export type PageMarginPreset = 'normal' | 'narrow' | 'wide' | 'custom';
export type RibbonTab = 'beranda' | 'sisipkan' | 'tata_letak' | 'tinjau' | 'tampilan';
export type TemplateId =
  | 'kosong'
  | 'surat_resmi'
  | 'cv'
  | 'laporan'
  | 'proposal'
  | 'invoice'
  | 'notulen';
export type TemplateCategory =
  | 'Semua'
  | 'Surat'
  | 'Laporan'
  | 'CV'
  | 'Proposal'
  | 'Invoice'
  | 'Notulen';
export type SaveStatus = 'saved' | 'saving' | 'unsaved' | 'error';
export type UILanguage = 'id' | 'en';
export type RulerUnit = 'cm' | 'in';

export type CustomStyleId =
  | 'normal'
  | 'title'
  | 'subtitle'
  | 'heading1'
  | 'heading2'
  | 'heading3'
  | 'quote'
  | 'code';

export interface StyleDefinition {
  id: CustomStyleId;
  label: string;
  fontFamily: string;
  fontSize: string;
  color: string;
  bold: boolean;
  italic: boolean;
  lineHeight: string;
}

export type TableThemeId =
  | 'classic'
  | 'corporate_blue'
  | 'minimal_gray'
  | 'emerald_zebra'
  | 'dark_slate';

export interface MarginValues {
  topMm: number;
  rightMm: number;
  bottomMm: number;
  leftMm: number;
  label: string;
  description: string;
}

export interface PageSetup {
  size: PageSize;
  orientation: PageOrientation;
  margins: PageMarginPreset;
  customMargins?: {
    topMm: number;
    rightMm: number;
    bottomMm: number;
    leftMm: number;
  };
}

export interface HeaderFooterConfig {
  enabled: boolean;
  differentFirstPage: boolean;
  firstPageHeaderText: string;
  firstPageFooterText: string;
  headerText: string;
  footerText: string;
  showPageNumbers: boolean;
}

export interface LokalDocument {
  id: string;
  title: string;
  content: string;
  wordCount: number;
  charCount: number;
  pageSetup: PageSetup;
  headerFooter: HeaderFooterConfig;
  createdAt: number;
  updatedAt: number;
}

export interface DocumentTemplate {
  id: string;
  name: string;
  category: Exclude<TemplateCategory, 'Semua'>;
  description: string;
  defaultTitle: string;
  content: string;
  isCustom?: boolean;
  createdAt?: number;
}

export interface AutocorrectEntry {
  shortcut: string;
  expansion: string;
}

export interface EditorSettings {
  theme: 'light' | 'dark';
  zoom: number;
  showRuler: boolean;
  focusMode: boolean;
  presentationMode: boolean;
  typewriterMode: boolean;
  language: UILanguage;
  defaultFont: string;
  autosaveIntervalSec: number;
  rulerUnit: RulerUnit;
  autocorrectEnabled: boolean;
  smartQuotesEnabled: boolean;
  markdownShortcutsEnabled: boolean;
}

export interface PaperDimensions {
  widthMm: number;
  heightMm: number;
  label: string;
}

export interface TocItem {
  id: string;
  level: 1 | 2 | 3;
  text: string;
  page: number;
  pos: number;
}

export const PAPER_DIMENSIONS: Record<PageSize, PaperDimensions> = {
  A4: { widthMm: 210, heightMm: 297, label: 'A4 (210 × 297 mm)' },
  Letter: { widthMm: 215.9, heightMm: 279.4, label: 'Letter (216 × 279 mm)' },
  Legal: { widthMm: 215.9, heightMm: 355.6, label: 'Legal (216 × 356 mm)' },
};

export const MARGIN_PRESETS: Record<Exclude<PageMarginPreset, 'custom'>, MarginValues> = {
  normal: {
    topMm: 25.4,
    rightMm: 25.4,
    bottomMm: 25.4,
    leftMm: 25.4,
    label: 'Normal',
    description: '2,54 cm di semua sisi',
  },
  narrow: {
    topMm: 12.7,
    rightMm: 12.7,
    bottomMm: 12.7,
    leftMm: 12.7,
    label: 'Sempit',
    description: '1,27 cm di semua sisi',
  },
  wide: {
    topMm: 25.4,
    rightMm: 50.8,
    bottomMm: 25.4,
    leftMm: 50.8,
    label: 'Lebar',
    description: 'Kiri & kanan 5,08 cm',
  },
};

export function resolvePageMargins(setup: PageSetup): {
  topMm: number;
  rightMm: number;
  bottomMm: number;
  leftMm: number;
} {
  if (setup.margins === 'custom' && setup.customMargins) {
    return setup.customMargins;
  }
  const preset = setup.margins === 'custom' ? 'normal' : setup.margins;
  const v = MARGIN_PRESETS[preset] ?? MARGIN_PRESETS.normal;
  return {
    topMm: v.topMm,
    rightMm: v.rightMm,
    bottomMm: v.bottomMm,
    leftMm: v.leftMm,
  };
}

export const FONT_FAMILIES = [
  { label: 'Inter (Bundel Lokal)', value: '"Inter", Calibri, system-ui, sans-serif' },
  { label: 'Source Serif 4 (Bundel Lokal)', value: '"Source Serif 4", Georgia, serif' },
  { label: 'JetBrains Mono (Bundel Lokal)', value: '"JetBrains Mono", "Courier New", monospace' },
  { label: 'Calibri', value: 'Calibri, "Inter", system-ui, sans-serif' },
  { label: 'Times New Roman', value: '"Times New Roman", "Source Serif 4", serif' },
  { label: 'Arial', value: 'Arial, Helvetica, sans-serif' },
  { label: 'Georgia', value: 'Georgia, "Source Serif 4", serif' },
  { label: 'Verdana', value: 'Verdana, Geneva, sans-serif' },
  { label: 'Courier New', value: '"Courier New", "JetBrains Mono", monospace' },
];

export const DEFAULT_STYLES: Record<CustomStyleId, StyleDefinition> = {
  normal: {
    id: 'normal',
    label: 'Normal',
    fontFamily: '"Inter", Calibri, system-ui, sans-serif',
    fontSize: '11pt',
    color: '#111827',
    bold: false,
    italic: false,
    lineHeight: '1.5',
  },
  title: {
    id: 'title',
    label: 'Judul',
    fontFamily: '"Inter", Calibri, system-ui, sans-serif',
    fontSize: '26pt',
    color: '#0f172a',
    bold: true,
    italic: false,
    lineHeight: '1.2',
  },
  subtitle: {
    id: 'subtitle',
    label: 'Subjudul',
    fontFamily: '"Inter", Calibri, system-ui, sans-serif',
    fontSize: '14pt',
    color: '#475569',
    bold: false,
    italic: true,
    lineHeight: '1.35',
  },
  heading1: {
    id: 'heading1',
    label: 'Heading 1',
    fontFamily: '"Inter", Calibri, system-ui, sans-serif',
    fontSize: '20pt',
    color: '#1e3a8a',
    bold: true,
    italic: false,
    lineHeight: '1.25',
  },
  heading2: {
    id: 'heading2',
    label: 'Heading 2',
    fontFamily: '"Inter", Calibri, system-ui, sans-serif',
    fontSize: '15pt',
    color: '#1d4ed8',
    bold: true,
    italic: false,
    lineHeight: '1.3',
  },
  heading3: {
    id: 'heading3',
    label: 'Heading 3',
    fontFamily: '"Inter", Calibri, system-ui, sans-serif',
    fontSize: '12.5pt',
    color: '#334155',
    bold: true,
    italic: false,
    lineHeight: '1.35',
  },
  quote: {
    id: 'quote',
    label: 'Kutipan',
    fontFamily: '"Source Serif 4", Georgia, serif',
    fontSize: '11pt',
    color: '#475569',
    bold: false,
    italic: true,
    lineHeight: '1.55',
  },
  code: {
    id: 'code',
    label: 'Kode',
    fontFamily: '"JetBrains Mono", "Courier New", monospace',
    fontSize: '10pt',
    color: '#0f172a',
    bold: false,
    italic: false,
    lineHeight: '1.45',
  },
};

export const TABLE_THEMES: { id: TableThemeId; label: string; headerBg: string; border: string }[] = [
  { id: 'classic', label: 'Klasik Polos', headerBg: '#f1f5f9', border: '#94a3b8' },
  { id: 'corporate_blue', label: 'Biru Korporat', headerBg: '#1e40af', border: '#93c5fd' },
  { id: 'minimal_gray', label: 'Abu Minimalis', headerBg: '#334155', border: '#cbd5e1' },
  { id: 'emerald_zebra', label: 'Hijau Zebra', headerBg: '#047857', border: '#a7f3d0' },
  { id: 'dark_slate', label: 'Gelap Elegan', headerBg: '#0f172a', border: '#64748b' },
];

export const FONT_SIZES = [
  '8pt', '9pt', '10pt', '11pt', '12pt', '14pt', '16pt', '18pt', '20pt', '24pt', '26pt', '28pt', '36pt', '48pt', '72pt',
];

export const LINE_HEIGHTS = [
  { label: '1,0 (Tunggal)', value: '1' },
  { label: '1,15 (Standar)', value: '1.15' },
  { label: '1,5', value: '1.5' },
  { label: '2,0 (Ganda)', value: '2' },
];

export const DEFAULT_AUTOCORRECT_ENTRIES: AutocorrectEntry[] = [
  { shortcut: 'tks', expansion: 'Terima kasih' },
  { shortcut: 'yth', expansion: 'Yang Terhormat' },
  { shortcut: 'ttd', expansion: 'Tertanda,' },
  { shortcut: 'dkk', expansion: 'dan kawan-kawan' },
  { shortcut: 'yg', expansion: 'yang' },
  { shortcut: 'dgn', expansion: 'dengan' },
  { shortcut: 'utk', expansion: 'untuk' },
  { shortcut: 'tsb', expansion: 'tersebut' },
  { shortcut: '(c)', expansion: '©' },
  { shortcut: '(r)', expansion: '®' },
  { shortcut: '(tm)', expansion: '™' },
  { shortcut: '-->', expansion: '→' },
  { shortcut: '<--', expansion: '←' },
  { shortcut: '+-', expansion: '±' },
];

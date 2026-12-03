export type PageSize = 'A4' | 'Letter' | 'Legal';
export type PageOrientation = 'portrait' | 'landscape';
export type PageMarginPreset = 'normal' | 'narrow' | 'wide';
export type RibbonTab = 'beranda' | 'sisipkan' | 'tata_letak' | 'tinjau' | 'tampilan';
export type TemplateId = 'kosong' | 'surat_resmi' | 'cv' | 'laporan';
export type SaveStatus = 'saved' | 'saving' | 'unsaved' | 'error';

export interface PageSetup {
  size: PageSize;
  orientation: PageOrientation;
  margins: PageMarginPreset;
}

export interface HeaderFooterConfig {
  enabled: boolean;
  headerText: string;
  footerText: string;
  showPageNumbers: boolean;
}

export interface LokalDocument {
  id: string;
  title: string;
  content: string; // HTML string stored cleanly for TipTap
  wordCount: number;
  charCount: number;
  pageSetup: PageSetup;
  headerFooter: HeaderFooterConfig;
  createdAt: number;
  updatedAt: number;
}

export interface EditorSettings {
  theme: 'light' | 'dark';
  zoom: number; // 50 to 200
  showRuler: boolean;
  focusMode: boolean;
}

export interface PaperDimensions {
  widthMm: number;
  heightMm: number;
  label: string;
}

export const PAPER_DIMENSIONS: Record<PageSize, PaperDimensions> = {
  A4: { widthMm: 210, heightMm: 297, label: 'A4 (210 × 297 mm)' },
  Letter: { widthMm: 215.9, heightMm: 279.4, label: 'Letter (216 × 279 mm)' },
  Legal: { widthMm: 215.9, heightMm: 355.6, label: 'Legal (216 × 356 mm)' },
};

export interface MarginValues {
  topMm: number;
  rightMm: number;
  bottomMm: number;
  leftMm: number;
  label: string;
  description: string;
}

export const MARGIN_PRESETS: Record<PageMarginPreset, MarginValues> = {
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

export const FONT_FAMILIES = [
  { label: 'Calibri (Default)', value: 'Calibri, "Segoe UI", system-ui, sans-serif' },
  { label: 'Segoe UI', value: '"Segoe UI", system-ui, sans-serif' },
  { label: 'Arial', value: 'Arial, Helvetica, sans-serif' },
  { label: 'Times New Roman', value: '"Times New Roman", Times, serif' },
  { label: 'Georgia', value: 'Georgia, serif' },
  { label: 'Cambria', value: 'Cambria, Georgia, serif' },
  { label: 'Verdana', value: 'Verdana, Geneva, sans-serif' },
  { label: 'Tahoma', value: 'Tahoma, Geneva, sans-serif' },
  { label: 'Courier New', value: '"Courier New", Courier, monospace' },
];

export const FONT_SIZES = [
  '8pt', '9pt', '10pt', '11pt', '12pt', '14pt', '16pt', '18pt', '20pt', '24pt', '28pt', '36pt', '48pt', '72pt',
];

export const LINE_HEIGHTS = [
  { label: '1,0 (Tunggal)', value: '1' },
  { label: '1,15 (Standar)', value: '1.15' },
  { label: '1,5', value: '1.5' },
  { label: '2,0 (Ganda)', value: '2' },
];

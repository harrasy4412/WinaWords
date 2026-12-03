import { useRef, useState } from 'react';
import type { Editor } from '@tiptap/react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  ArrowRight,
  BarChart3,
  Bold,
  BookOpen,
  CheckSquare,
  ChevronDown,
  Circle,
  ClipboardPaste,
  Columns,
  Command,
  Eraser,
  Eye,
  FilePlus2,
  FileText,
  Hash,
  Highlighter,
  ImagePlus,
  IndentDecrease,
  IndentIncrease,
  Italic,
  Link2,
  List,
  ListOrdered,
  ListTree,
  Mail,
  Maximize2,
  Merge,
  Minus,
  Moon,
  PaintBucket,
  Paintbrush,
  Palette,
  Redo2,
  Rows,
  Ruler as RulerIcon,
  Search,
  SeparatorHorizontal,
  Settings,
  Sigma,
  Sparkles,
  SplitSquareHorizontal,
  Square,
  Strikethrough,
  Subscript,
  Sun,
  Superscript,
  Table as TableIcon,
  Trash2,
  Type,
  Underline,
  Undo2,
  Unlink,
} from 'lucide-react';
import { captureFormatFromEditor } from '../lib/extensions';
import { getUILabels } from '../lib/i18n';
import { useDocStore } from '../store/useDocStore';
import {
  FONT_FAMILIES,
  FONT_SIZES,
  LINE_HEIGHTS,
  MARGIN_PRESETS,
  PAPER_DIMENSIONS,
  TABLE_THEMES,
  resolvePageMargins,
  type CustomStyleId,
  type PageMarginPreset,
  type PageOrientation,
  type PageSize,
  type RibbonTab,
} from '../types/document';

interface RibbonProps {
  editor: Editor | null;
  pageCount: number;
}

const TEXT_COLORS = [
  '#111827',
  '#334155',
  '#64748b',
  '#dc2626',
  '#ea580c',
  '#d97706',
  '#16a34a',
  '#0d9488',
  '#2563eb',
  '#1e3a8a',
  '#7c3aed',
  '#db2777',
];

const CELL_COLORS = [
  '#ffffff',
  '#f1f5f9',
  '#dbeafe',
  '#dcfce7',
  '#fef9c3',
  '#fee2e2',
  '#ede9fe',
];

const HIGHLIGHT_COLORS = [
  { label: 'Kuning', value: '#fef08a' },
  { label: 'Hijau', value: '#bbf7d0' },
  { label: 'Biru Muda', value: '#bae6fd' },
  { label: 'Merah Muda', value: '#fbcfe8' },
  { label: 'Oranye', value: '#fed7aa' },
];

const RIBBON_TABS: { id: RibbonTab; label: string }[] = [
  { id: 'beranda', label: 'Beranda' },
  { id: 'sisipkan', label: 'Sisipkan' },
  { id: 'tata_letak', label: 'Tata Letak' },
  { id: 'tinjau', label: 'Tinjau' },
  { id: 'tampilan', label: 'Tampilan' },
];

export function Ribbon({ editor, pageCount }: RibbonProps) {
  const activeRibbonTab = useDocStore((s) => s.activeRibbonTab);
  const setActiveRibbonTab = useDocStore((s) => s.setActiveRibbonTab);
  const setFileMenuOpen = useDocStore((s) => s.setFileMenuOpen);
  const setFindReplaceOpen = useDocStore((s) => s.setFindReplaceOpen);
  const setMathModalOpen = useDocStore((s) => s.setMathModalOpen);
  const setSymbolModalOpen = useDocStore((s) => s.setSymbolModalOpen);
  const setChartModalOpen = useDocStore((s) => s.setChartModalOpen);
  const setStyleModalOpen = useDocStore((s) => s.setStyleModalOpen);
  const setMailMergeOpen = useDocStore((s) => s.setMailMergeOpen);
  const setSettingsOpen = useDocStore((s) => s.setSettingsOpen);
  const setStatsModalOpen = useDocStore((s) => s.setStatsModalOpen);
  const setCommandPaletteOpen = useDocStore((s) => s.setCommandPaletteOpen);
  const formatPainterStyle = useDocStore((s) => s.formatPainterStyle);
  const setFormatPainterStyle = useDocStore((s) => s.setFormatPainterStyle);
  const activeDocId = useDocStore((s) => s.activeDocId);
  const documents = useDocStore((s) => s.documents);
  const customStyles = useDocStore((s) => s.customStyles);
  const updatePageSetup = useDocStore((s) => s.updatePageSetup);
  const updateHeaderFooter = useDocStore((s) => s.updateHeaderFooter);
  const settings = useDocStore((s) => s.settings);
  const updateSettings = useDocStore((s) => s.updateSettings);
  const showToast = useDocStore((s) => s.showToast);

  const labels = getUILabels(settings.language);
  const activeDoc = documents.find((d) => d.id === activeDocId) ?? null;

  const [openPopover, setOpenPopover] = useState<
    | 'color'
    | 'highlight'
    | 'lineHeight'
    | 'table'
    | 'tableStyle'
    | 'cellBg'
    | 'tableBorder'
    | 'link'
    | 'shapes'
    | 'paste'
    | null
  >(null);
  const [tableHover, setTableHover] = useState<{ rows: number; cols: number }>({
    rows: 3,
    cols: 3,
  });
  const [linkUrl, setLinkUrl] = useState('');
  const [linkText, setLinkText] = useState('');
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  const activeFontFamily =
    (editor?.getAttributes('textStyle').fontFamily as string | undefined) ||
    FONT_FAMILIES[0].value;
  const activeFontSize =
    (editor?.getAttributes('textStyle').fontSize as string | undefined) || '11pt';
  const activeTextColor =
    (editor?.getAttributes('textStyle').color as string | undefined) || '#111827';

  const applyQuickStyle = (styleId: CustomStyleId) => {
    if (!editor) return;
    const def = customStyles[styleId];
    const chain = editor.chain().focus();

    if (styleId === 'normal') {
      chain.setParagraph().unsetAllMarks().run();
      return;
    }
    if (styleId === 'heading1') {
      chain.setHeading({ level: 1 }).run();
      return;
    }
    if (styleId === 'heading2') {
      chain.setHeading({ level: 2 }).run();
      return;
    }
    if (styleId === 'heading3') {
      chain.setHeading({ level: 3 }).run();
      return;
    }
    if (styleId === 'quote') {
      chain.toggleBlockquote().run();
      return;
    }
    if (styleId === 'code') {
      chain.toggleCodeBlock().run();
      return;
    }

    // Judul / Subjudul apply rich marks directly onto paragraph
    chain
      .setParagraph()
      .setFontFamily(def.fontFamily)
      .setFontSize(def.fontSize)
      .setColor(def.color)
      .setParagraphLineHeight(def.lineHeight);
    if (def.bold) chain.setBold();
    else chain.unsetBold();
    if (def.italic) chain.setItalic();
    else chain.unsetItalic();
    chain.run();
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !editor) return;

    if (!file.type.startsWith('image/')) {
      showToast('error', 'Berkas yang dipilih bukan gambar yang valid.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast('error', 'Ukuran gambar melebihi batas 5 MB untuk penyimpanan lokal.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result === 'string') {
        editor.chain().focus().setImage({ src: result, alt: file.name }).run();
      }
    };
    reader.onerror = () => {
      showToast('error', 'Gagal membaca berkas gambar.');
    };
    reader.readAsDataURL(file);
  };

  const openLinkPopover = () => {
    if (!editor) return;
    const prevHref = (editor.getAttributes('link').href as string | undefined) || '';
    const { from, to } = editor.state.selection;
    const selectedText = editor.state.doc.textBetween(from, to, ' ');
    setLinkUrl(prevHref);
    setLinkText(selectedText);
    setOpenPopover(openPopover === 'link' ? null : 'link');
  };

  const applyLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editor) return;
    const url = linkUrl.trim();
    if (!url) {
      editor.chain().focus().unsetLink().run();
      setOpenPopover(null);
      return;
    }
    const normalizedUrl =
      /^https?:\/\//i.test(url) || url.startsWith('mailto:') ? url : `https://${url}`;

    const { from, to } = editor.state.selection;
    if (from === to && linkText.trim()) {
      editor
        .chain()
        .focus()
        .insertContent({
          type: 'text',
          text: linkText.trim(),
          marks: [{ type: 'link', attrs: { href: normalizedUrl } }],
        })
        .run();
    } else {
      editor.chain().focus().extendMarkRange('link').setLink({ href: normalizedUrl }).run();
    }
    setOpenPopover(null);
  };

  const plainText = editor?.getText() || '';
  const wordCount = activeDoc?.wordCount ?? 0;
  const charWithSpaces = plainText.length;
  const paragraphCount = editor ? editor.state.doc.content.childCount : 0;
  const readingMinutes = Math.max(1, Math.ceil(wordCount / 200));

  const btnClass = (active = false) =>
    `h-7 px-2 rounded flex items-center justify-center gap-1 text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
      active
        ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/60 dark:text-blue-200 font-medium'
        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800'
    } disabled:opacity-40 disabled:pointer-events-none`;

  const iconBtnClass = (active = false) =>
    `w-7 h-7 rounded flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
      active
        ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/60 dark:text-blue-200'
        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800'
    } disabled:opacity-40 disabled:pointer-events-none`;

  const currentMargins = activeDoc ? resolvePageMargins(activeDoc.pageSetup) : null;

  return (
    <div className="no-print bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 select-none shrink-0 relative z-20">
      {/* Ribbon Tab Strip */}
      <nav
        className="flex items-center gap-1 px-3 pt-1.5 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 overflow-x-auto"
        aria-label="Menu pita"
      >
        <button
          type="button"
          onClick={() => {
            setOpenPopover(null);
            setFileMenuOpen(true);
          }}
          className="px-3.5 py-1.5 mb-0.5 rounded-t text-xs font-semibold bg-[#1e40af] hover:bg-blue-800 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {labels.tabs.file}
        </button>

        {RIBBON_TABS.map((tab) => {
          const isActive = activeRibbonTab === tab.id;
          const localizedLabel =
            tab.id === 'beranda'
              ? labels.tabs.home
              : tab.id === 'sisipkan'
                ? labels.tabs.insert
                : tab.id === 'tata_letak'
                  ? labels.tabs.layout
                  : tab.id === 'tinjau'
                    ? labels.tabs.review
                    : labels.tabs.view;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setOpenPopover(null);
                setActiveRibbonTab(tab.id);
              }}
              className={`px-3.5 py-1.5 text-xs rounded-t border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isActive
                  ? 'border-[#1e40af] dark:border-blue-400 text-[#1e40af] dark:text-blue-300 font-semibold bg-white dark:bg-slate-950'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-800/60'
              }`}
            >
              {localizedLabel}
            </button>
          );
        })}
      </nav>

      {/* Ribbon Active Tab Content */}
      <div className="px-3 py-2 bg-white dark:bg-slate-950 flex items-center gap-3 overflow-x-auto min-h-[60px]">
        {/* TAB: BERANDA */}
        {activeRibbonTab === 'beranda' && (
          <>
            {/* Riwayat, Pelukis Format & Tempel Spesial */}
            <div className="flex flex-col items-center gap-1 pr-3 border-r border-slate-200 dark:border-slate-800 shrink-0">
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => editor?.chain().focus().undo().run()}
                  disabled={!editor?.can().undo()}
                  title="Urungkan (Ctrl+Z)"
                  aria-label="Urungkan"
                  className={iconBtnClass()}
                >
                  <Undo2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => editor?.chain().focus().redo().run()}
                  disabled={!editor?.can().redo()}
                  title="Ulangi (Ctrl+Y)"
                  aria-label="Ulangi"
                  className={iconBtnClass()}
                >
                  <Redo2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!editor) return;
                    if (formatPainterStyle) {
                      setFormatPainterStyle(null);
                    } else {
                      setFormatPainterStyle(captureFormatFromEditor(editor));
                      showToast(
                        'info',
                        'Format disalin. Pilih teks target untuk menerapkannya.',
                      );
                    }
                  }}
                  title="Pelukis Format (Salin & Terapkan Gaya)"
                  aria-label="Pelukis Format"
                  className={iconBtnClass(Boolean(formatPainterStyle))}
                >
                  <Paintbrush className="w-3.5 h-3.5" />
                </button>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenPopover(openPopover === 'paste' ? null : 'paste')
                    }
                    title="Tempel Spesial"
                    aria-label="Tempel Spesial"
                    className={btnClass(openPopover === 'paste')}
                  >
                    <ClipboardPaste className="w-3.5 h-3.5" />
                    <ChevronDown className="w-3 h-3 opacity-60" />
                  </button>
                  {openPopover === 'paste' && (
                    <div className="fixed mt-1.5 z-50 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md shadow-lg py-1 w-48">
                      <button
                        type="button"
                        onClick={() => {
                          setOpenPopover(null);
                          void navigator.clipboard
                            ?.readText()
                            .then((txt) => {
                              if (txt) editor?.chain().focus().insertContent(txt).run();
                            })
                            .catch(() =>
                              showToast('info', 'Gunakan Ctrl+V untuk menempel.'),
                            );
                        }}
                        className="w-full text-left px-3 py-1.5 text-xs hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        Tempel sebagai Teks Biasa
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenPopover(null);
                          void navigator.clipboard
                            ?.readText()
                            .then((txt) => {
                              if (txt) {
                                editor
                                  ?.chain()
                                  .focus()
                                  .unsetAllMarks()
                                  .insertContent(txt.replace(/\r?\n+/g, ' '))
                                  .run();
                              }
                            })
                            .catch(() =>
                              showToast('info', 'Gunakan Ctrl+Shift+V untuk tempel tanpa format.'),
                            );
                        }}
                        className="w-full text-left px-3 py-1.5 text-xs hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        Tempel Tanpa Format (Ctrl+Shift+V)
                      </button>
                    </div>
                  )}
                </div>
              </div>
              <span className="text-[10px] text-slate-400 dark:text-slate-500">
                Papan Klip
              </span>
            </div>

            {/* Huruf */}
            <div className="flex flex-col items-center gap-1 pr-3 border-r border-slate-200 dark:border-slate-800 shrink-0">
              <div className="flex items-center gap-1">
                <select
                  value={activeFontFamily}
                  onChange={(e) =>
                    editor?.chain().focus().setFontFamily(e.target.value).run()
                  }
                  aria-label="Jenis huruf"
                  className="h-7 w-32 px-2 text-xs rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-600 cursor-pointer"
                >
                  {FONT_FAMILIES.map((f) => (
                    <option key={f.label} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>

                <select
                  value={activeFontSize}
                  onChange={(e) =>
                    editor?.chain().focus().setFontSize(e.target.value).run()
                  }
                  aria-label="Ukuran huruf"
                  className="h-7 w-14 px-1.5 text-xs tabular-nums rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-600 cursor-pointer"
                >
                  {FONT_SIZES.map((sz) => (
                    <option key={sz} value={sz}>
                      {sz.replace('pt', '')}
                    </option>
                  ))}
                </select>

                <div className="w-px h-5 bg-slate-200 dark:bg-slate-800 mx-0.5" />

                <button
                  type="button"
                  onClick={() => editor?.chain().focus().toggleBold().run()}
                  title="Tebal (Ctrl+B)"
                  className={iconBtnClass(editor?.isActive('bold'))}
                >
                  <Bold className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => editor?.chain().focus().toggleItalic().run()}
                  title="Miring (Ctrl+I)"
                  className={iconBtnClass(editor?.isActive('italic'))}
                >
                  <Italic className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => editor?.chain().focus().toggleUnderline().run()}
                  title="Garis Bawah (Ctrl+U)"
                  className={iconBtnClass(editor?.isActive('underline'))}
                >
                  <Underline className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => editor?.chain().focus().toggleStrike().run()}
                  title="Coret Teks"
                  className={iconBtnClass(editor?.isActive('strike'))}
                >
                  <Strikethrough className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => editor?.chain().focus().toggleSubscript().run()}
                  title="Subskrip"
                  className={iconBtnClass(editor?.isActive('subscript'))}
                >
                  <Subscript className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => editor?.chain().focus().toggleSuperscript().run()}
                  title="Superskrip"
                  className={iconBtnClass(editor?.isActive('superscript'))}
                >
                  <Superscript className="w-3.5 h-3.5" />
                </button>

                {/* Text Color Popover */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenPopover(openPopover === 'color' ? null : 'color')
                    }
                    title="Warna Teks"
                    className={btnClass(openPopover === 'color')}
                  >
                    <Palette className="w-3.5 h-3.5" />
                    <span
                      className="w-3 h-1 rounded-xs"
                      style={{ backgroundColor: activeTextColor }}
                    />
                    <ChevronDown className="w-3 h-3 opacity-60" />
                  </button>
                  {openPopover === 'color' && (
                    <div className="fixed mt-1.5 z-50 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md shadow-lg p-2.5 w-48">
                      <div className="text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-2">
                        Warna Teks
                      </div>
                      <div className="grid grid-cols-6 gap-1.5 mb-2">
                        {TEXT_COLORS.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() => {
                              editor?.chain().focus().setColor(hex).run();
                              setOpenPopover(null);
                            }}
                            className="w-6 h-6 rounded border border-slate-300 dark:border-slate-700 cursor-pointer hover:scale-110 transition-transform"
                            style={{ backgroundColor: hex }}
                            title={hex}
                          />
                        ))}
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800">
                        <label className="flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300 cursor-pointer">
                          <input
                            type="color"
                            value={activeTextColor}
                            onChange={(e) =>
                              editor?.chain().focus().setColor(e.target.value).run()
                            }
                            className="w-5 h-5 p-0 border-0 rounded cursor-pointer"
                          />
                          <span>Kustom</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            editor?.chain().focus().unsetColor().run();
                            setOpenPopover(null);
                          }}
                          className="text-[11px] text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                        >
                          Default
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Highlight Color Popover */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenPopover(openPopover === 'highlight' ? null : 'highlight')
                    }
                    title="Warna Sorotan (Highlight)"
                    className={btnClass(editor?.isActive('highlight'))}
                  >
                    <Highlighter className="w-3.5 h-3.5" />
                    <ChevronDown className="w-3 h-3 opacity-60" />
                  </button>
                  {openPopover === 'highlight' && (
                    <div className="fixed mt-1.5 z-50 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md shadow-lg p-2.5 w-44">
                      <div className="text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-2">
                        Sorot Teks
                      </div>
                      <div className="flex items-center gap-1.5 mb-2">
                        {HIGHLIGHT_COLORS.map((hl) => (
                          <button
                            key={hl.value}
                            type="button"
                            onClick={() => {
                              editor
                                ?.chain()
                                .focus()
                                .toggleHighlight({ color: hl.value })
                                .run();
                              setOpenPopover(null);
                            }}
                            title={hl.label}
                            className="w-6 h-6 rounded border border-slate-300 dark:border-slate-700 cursor-pointer hover:scale-110 transition-transform"
                            style={{ backgroundColor: hl.value }}
                          />
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          editor?.chain().focus().unsetHighlight().run();
                          setOpenPopover(null);
                        }}
                        className="w-full text-left text-[11px] text-slate-600 dark:text-slate-300 hover:text-blue-600 pt-1.5 border-t border-slate-200 dark:border-slate-800 cursor-pointer"
                      >
                        Hapus Sorotan
                      </button>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    editor?.chain().focus().unsetAllMarks().clearNodes().run()
                  }
                  title="Bersihkan Format"
                  className={iconBtnClass()}
                >
                  <Eraser className="w-3.5 h-3.5" />
                </button>
              </div>
              <span className="text-[10px] text-slate-400 dark:text-slate-500">Huruf</span>
            </div>

            {/* Paragraf */}
            <div className="flex flex-col items-center gap-1 pr-3 border-r border-slate-200 dark:border-slate-800 shrink-0">
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => editor?.chain().focus().setTextAlign('left').run()}
                  title="Rata Kiri"
                  className={iconBtnClass(editor?.isActive({ textAlign: 'left' }))}
                >
                  <AlignLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => editor?.chain().focus().setTextAlign('center').run()}
                  title="Rata Tengah"
                  className={iconBtnClass(editor?.isActive({ textAlign: 'center' }))}
                >
                  <AlignCenter className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => editor?.chain().focus().setTextAlign('right').run()}
                  title="Rata Kanan"
                  className={iconBtnClass(editor?.isActive({ textAlign: 'right' }))}
                >
                  <AlignRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => editor?.chain().focus().setTextAlign('justify').run()}
                  title="Rata Kiri-Kanan"
                  className={iconBtnClass(editor?.isActive({ textAlign: 'justify' }))}
                >
                  <AlignJustify className="w-3.5 h-3.5" />
                </button>

                <div className="w-px h-5 bg-slate-200 dark:bg-slate-800 mx-1" />

                <button
                  type="button"
                  onClick={() => editor?.chain().focus().toggleBulletList().run()}
                  title="Daftar Poin"
                  className={iconBtnClass(editor?.isActive('bulletList'))}
                >
                  <List className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => editor?.chain().focus().toggleOrderedList().run()}
                  title="Daftar Bernomor"
                  className={iconBtnClass(editor?.isActive('orderedList'))}
                >
                  <ListOrdered className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => editor?.chain().focus().toggleTaskList().run()}
                  title="Daftar Periksa (Checklist)"
                  className={iconBtnClass(editor?.isActive('taskList'))}
                >
                  <CheckSquare className="w-3.5 h-3.5" />
                </button>

                <div className="w-px h-5 bg-slate-200 dark:bg-slate-800 mx-1" />

                <button
                  type="button"
                  onClick={() => editor?.chain().focus().decreaseIndent().run()}
                  title="Kurangi Indentasi"
                  className={iconBtnClass()}
                >
                  <IndentDecrease className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => editor?.chain().focus().increaseIndent().run()}
                  title="Tambah Indentasi"
                  className={iconBtnClass()}
                >
                  <IndentIncrease className="w-3.5 h-3.5" />
                </button>

                <div className="relative ml-0.5">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenPopover(openPopover === 'lineHeight' ? null : 'lineHeight')
                    }
                    title="Spasi Baris"
                    className={btnClass(openPopover === 'lineHeight')}
                  >
                    <span>Spasi</span>
                    <ChevronDown className="w-3 h-3 opacity-60" />
                  </button>
                  {openPopover === 'lineHeight' && (
                    <div className="fixed mt-1.5 z-50 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md shadow-lg py-1 w-36">
                      {LINE_HEIGHTS.map((lh) => (
                        <button
                          key={lh.value}
                          type="button"
                          onClick={() => {
                            editor?.chain().focus().setParagraphLineHeight(lh.value).run();
                            setOpenPopover(null);
                          }}
                          className="w-full text-left px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          {lh.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <span className="text-[10px] text-slate-400 dark:text-slate-500">Paragraf</span>
            </div>

            {/* Style Gallery */}
            <div className="flex flex-col items-center gap-1 shrink-0">
              <div className="flex items-center gap-1">
                {(
                  [
                    { id: 'normal', active: editor?.isActive('paragraph') && !editor?.isActive('blockquote') },
                    { id: 'title', active: false },
                    { id: 'subtitle', active: false },
                    { id: 'heading1', active: editor?.isActive('heading', { level: 1 }) },
                    { id: 'heading2', active: editor?.isActive('heading', { level: 2 }) },
                    { id: 'heading3', active: editor?.isActive('heading', { level: 3 }) },
                    { id: 'quote', active: editor?.isActive('blockquote') },
                    { id: 'code', active: editor?.isActive('codeBlock') },
                  ] as { id: CustomStyleId; active?: boolean }[]
                ).map((item) => {
                  const styleDef = customStyles[item.id];
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => applyQuickStyle(item.id)}
                      className={`h-7 px-2 rounded border text-[11px] whitespace-nowrap cursor-pointer transition-colors ${
                        item.active
                          ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-500 text-blue-800 dark:text-blue-200 font-semibold'
                          : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-400'
                      }`}
                    >
                      {styleDef.label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setStyleModalOpen(true)}
                  title="Ubah & Simpan Gaya Kustom"
                  className={btnClass()}
                >
                  <Palette className="w-3.5 h-3.5" />
                  <span>Ubah Gaya</span>
                </button>
              </div>
              <span className="text-[10px] text-slate-400 dark:text-slate-500">Galeri Gaya</span>
            </div>
          </>
        )}

        {/* TAB: SISIPKAN */}
        {activeRibbonTab === 'sisipkan' && (
          <>
            {/* Tabel & Alat Tabel Lanjutan */}
            <div className="flex flex-col items-center gap-1 pr-3 border-r border-slate-200 dark:border-slate-800 shrink-0">
              <div className="flex items-center gap-1">
                <div className="relative">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenPopover(openPopover === 'table' ? null : 'table')
                    }
                    className={btnClass(openPopover === 'table')}
                  >
                    <TableIcon className="w-3.5 h-3.5" />
                    <span>Tabel</span>
                    <ChevronDown className="w-3 h-3 opacity-60" />
                  </button>
                  {openPopover === 'table' && (
                    <div className="fixed mt-1.5 z-50 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md shadow-lg p-3">
                      <div className="text-[11px] font-medium text-slate-700 dark:text-slate-200 mb-2 tabular-nums">
                        Tabel {tableHover.rows} × {tableHover.cols}
                      </div>
                      <div className="grid grid-cols-8 gap-1">
                        {Array.from({ length: 8 }).map((_, rIdx) =>
                          Array.from({ length: 8 }).map((__, cIdx) => {
                            const r = rIdx + 1;
                            const c = cIdx + 1;
                            const active = r <= tableHover.rows && c <= tableHover.cols;
                            return (
                              <button
                                key={`${r}-${c}`}
                                type="button"
                                onMouseEnter={() => setTableHover({ rows: r, cols: c })}
                                onClick={() => {
                                  editor
                                    ?.chain()
                                    .focus()
                                    .insertTable({ rows: r, cols: c, withHeaderRow: true })
                                    .run();
                                  setOpenPopover(null);
                                }}
                                aria-label={`Sisipkan tabel ${r} kali ${c}`}
                                className={`w-4 h-4 border rounded-xs cursor-pointer ${
                                  active
                                    ? 'bg-blue-600 border-blue-700'
                                    : 'bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-600'
                                }`}
                              />
                            );
                          }),
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {editor?.isActive('table') && (
                  <>
                    <button
                      type="button"
                      onClick={() => editor.chain().focus().addRowAfter().run()}
                      title="Tambah Baris di Bawah"
                      className={iconBtnClass()}
                    >
                      <Rows className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => editor.chain().focus().addColumnAfter().run()}
                      title="Tambah Kolom di Kanan"
                      className={iconBtnClass()}
                    >
                      <Columns className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => editor.chain().focus().mergeCells().run()}
                      disabled={!editor.can().mergeCells()}
                      title="Gabung Sel (Merge Cells)"
                      className={btnClass()}
                    >
                      <Merge className="w-3.5 h-3.5" />
                      <span>Gabung</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => editor.chain().focus().splitCell().run()}
                      disabled={!editor.can().splitCell()}
                      title="Pisah Sel (Split Cell)"
                      className={btnClass()}
                    >
                      <SplitSquareHorizontal className="w-3.5 h-3.5" />
                      <span>Pisah</span>
                    </button>

                    {/* Cell Background */}
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() =>
                          setOpenPopover(openPopover === 'cellBg' ? null : 'cellBg')
                        }
                        title="Warna Latar Sel"
                        className={iconBtnClass(openPopover === 'cellBg')}
                      >
                        <PaintBucket className="w-3.5 h-3.5" />
                      </button>
                      {openPopover === 'cellBg' && (
                        <div className="fixed mt-1.5 z-50 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md shadow-lg p-2.5 w-44">
                          <div className="text-[11px] font-medium mb-2">Warna Latar Sel</div>
                          <div className="flex flex-wrap gap-1.5 mb-2">
                            {CELL_COLORS.map((c) => (
                              <button
                                key={c}
                                type="button"
                                onClick={() => {
                                  editor.chain().focus().setCellBackground(c).run();
                                  setOpenPopover(null);
                                }}
                                className="w-6 h-6 rounded border border-slate-300 cursor-pointer"
                                style={{ backgroundColor: c }}
                              />
                            ))}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              editor.chain().focus().setCellBackground(null).run();
                              setOpenPopover(null);
                            }}
                            className="text-[11px] text-blue-600 hover:underline cursor-pointer"
                          >
                            Tanpa warna
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Table Theme Gallery & Borders */}
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() =>
                          setOpenPopover(openPopover === 'tableStyle' ? null : 'tableStyle')
                        }
                        className={btnClass(openPopover === 'tableStyle')}
                      >
                        <span>Gaya Tabel</span>
                        <ChevronDown className="w-3 h-3 opacity-60" />
                      </button>
                      {openPopover === 'tableStyle' && (
                        <div className="fixed mt-1.5 z-50 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md shadow-lg p-2.5 w-52 space-y-2">
                          <div className="text-[11px] font-semibold">Galeri Gaya Tabel</div>
                          <div className="space-y-1">
                            {TABLE_THEMES.map((t) => (
                              <button
                                key={t.id}
                                type="button"
                                onClick={() => {
                                  editor.chain().focus().setTableTheme(t.id).run();
                                  setOpenPopover(null);
                                }}
                                className="w-full flex items-center gap-2 px-2 py-1.5 rounded text-xs hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                              >
                                <span
                                  className="w-4 h-4 rounded-xs border"
                                  style={{ backgroundColor: t.headerBg, borderColor: t.border }}
                                />
                                <span>{t.label}</span>
                              </button>
                            ))}
                          </div>
                          <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                            <div className="text-[11px] font-semibold mb-1">Perataan Vertikal Sel</div>
                            <div className="flex gap-1">
                              {(['top', 'middle', 'bottom'] as const).map((va) => (
                                <button
                                  key={va}
                                  type="button"
                                  onClick={() => {
                                    editor.chain().focus().setCellVerticalAlign(va).run();
                                    setOpenPopover(null);
                                  }}
                                  className="flex-1 px-1.5 py-1 text-[11px] rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                                >
                                  {va === 'top' ? 'Atas' : va === 'middle' ? 'Tengah' : 'Bawah'}
                                </button>
                              ))}
                            </div>
                          </div>
                          <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                            <div className="text-[11px] font-semibold mb-1">Jenis Garis Tabel</div>
                            <div className="flex gap-1">
                              {(['solid', 'dashed', 'dotted', 'none'] as const).map((bs) => (
                                <button
                                  key={bs}
                                  type="button"
                                  onClick={() => {
                                    editor.chain().focus().setTableBorders({ borderStyle: bs }).run();
                                    setOpenPopover(null);
                                  }}
                                  className="flex-1 px-1 py-1 text-[10px] rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                                >
                                  {bs === 'solid'
                                    ? 'Penuh'
                                    : bs === 'dashed'
                                      ? 'Putus'
                                      : bs === 'dotted'
                                        ? 'Titik'
                                        : 'Tanpa'}
                                </button>
                              ))}
                            </div>
                          </div>
                          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
                            <button
                              type="button"
                              onClick={() => {
                                editor.chain().focus().toggleHeaderRow().run();
                                setOpenPopover(null);
                              }}
                              className="text-[11px] text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                            >
                              Baris Header Berulang
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                editor.chain().focus().deleteTable().run();
                                setOpenPopover(null);
                              }}
                              className="text-[11px] text-red-600 hover:underline cursor-pointer"
                            >
                              Hapus Tabel
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
              <span className="text-[10px] text-slate-400 dark:text-slate-500">Tabel</span>
            </div>

            {/* Media, Bentuk & Grafik */}
            <div className="flex flex-col items-center gap-1 pr-3 border-r border-slate-200 dark:border-slate-800 shrink-0">
              <div className="flex items-center gap-1">
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => imageInputRef.current?.click()}
                  className={btnClass()}
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  <span>Gambar</span>
                </button>

                {/* Shapes & Text Box */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenPopover(openPopover === 'shapes' ? null : 'shapes')
                    }
                    className={btnClass(openPopover === 'shapes')}
                  >
                    <Square className="w-3.5 h-3.5" />
                    <span>Bentuk</span>
                    <ChevronDown className="w-3 h-3 opacity-60" />
                  </button>
                  {openPopover === 'shapes' && (
                    <div className="fixed mt-1.5 z-50 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md shadow-lg py-1 w-44">
                      <button
                        type="button"
                        onClick={() => {
                          editor?.chain().focus().insertShape('rect').run();
                          setOpenPopover(null);
                        }}
                        className="w-full px-3 py-1.5 text-left text-xs flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Square className="w-3.5 h-3.5" />
                        <span>Persegi</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          editor?.chain().focus().insertShape('circle').run();
                          setOpenPopover(null);
                        }}
                        className="w-full px-3 py-1.5 text-left text-xs flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Circle className="w-3.5 h-3.5" />
                        <span>Lingkaran</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          editor?.chain().focus().insertShape('arrow').run();
                          setOpenPopover(null);
                        }}
                        className="w-full px-3 py-1.5 text-left text-xs flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <ArrowRight className="w-3.5 h-3.5" />
                        <span>Panah</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          editor?.chain().focus().insertShape('line').run();
                          setOpenPopover(null);
                        }}
                        className="w-full px-3 py-1.5 text-left text-xs flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                        <span>Garis</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          editor?.chain().focus().insertShape('textbox').run();
                          setOpenPopover(null);
                        }}
                        className="w-full px-3 py-1.5 text-left text-xs flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Type className="w-3.5 h-3.5" />
                        <span>Kotak Teks</span>
                      </button>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setChartModalOpen(true, null)}
                  className={btnClass()}
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  <span>Grafik</span>
                </button>

                <div className="relative">
                  <button
                    type="button"
                    onClick={openLinkPopover}
                    className={btnClass(editor?.isActive('link'))}
                  >
                    <Link2 className="w-3.5 h-3.5" />
                    <span>Tautan</span>
                  </button>
                  {openPopover === 'link' && (
                    <form
                      onSubmit={applyLink}
                      className="fixed mt-1.5 z-50 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md shadow-lg p-3 w-72 space-y-2"
                    >
                      <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                        Sisipkan Tautan
                      </div>
                      <input
                        type="text"
                        placeholder="Teks tampilan (opsional)"
                        value={linkText}
                        onChange={(e) => setLinkText(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                      />
                      <input
                        type="text"
                        placeholder="https://contoh.id"
                        value={linkUrl}
                        onChange={(e) => setLinkUrl(e.target.value)}
                        autoFocus
                        className="w-full px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                      />
                      <div className="flex items-center justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setOpenPopover(null)}
                          className="px-2.5 py-1 text-xs rounded text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          Batal
                        </button>
                        <button
                          type="submit"
                          className="px-3 py-1 text-xs font-medium rounded bg-[#1e40af] text-white hover:bg-blue-800 cursor-pointer"
                        >
                          Terapkan
                        </button>
                      </div>
                    </form>
                  )}
                </div>

                {editor?.isActive('link') && (
                  <button
                    type="button"
                    onClick={() => editor.chain().focus().unsetLink().run()}
                    title="Hapus Tautan"
                    className={iconBtnClass()}
                  >
                    <Unlink className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <span className="text-[10px] text-slate-400 dark:text-slate-500">
                Ilustrasi &amp; Tautan
              </span>
            </div>

            {/* Referensi, Matematika & Simbol */}
            <div className="flex flex-col items-center gap-1 pr-3 border-r border-slate-200 dark:border-slate-800 shrink-0">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => editor?.chain().focus().insertToc().run()}
                  className={btnClass()}
                  title="Sisipkan Daftar Isi Otomatis dari Heading 1–3"
                >
                  <ListTree className="w-3.5 h-3.5" />
                  <span>Daftar Isi</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    editor?.chain().focus().insertFootnote('Sumber / keterangan catatan kaki.').run()
                  }
                  className={btnClass()}
                  title="Sisipkan Catatan Kaki (Footnote)"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Footnote</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    editor?.chain().focus().insertEndnote('Referensi catatan akhir.').run()
                  }
                  className={btnClass()}
                  title="Sisipkan Catatan Akhir (Endnote)"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Endnote</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMathModalOpen(true, null)}
                  className={btnClass()}
                  title="Sisipkan Persamaan Matematika (KaTeX)"
                >
                  <Sigma className="w-3.5 h-3.5" />
                  <span>Rumus</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSymbolModalOpen(true)}
                  className={btnClass()}
                  title="Sisipkan Simbol & Karakter Khusus"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Simbol</span>
                </button>
              </div>
              <span className="text-[10px] text-slate-400 dark:text-slate-500">
                Referensi &amp; Simbol
              </span>
            </div>

            {/* Halaman */}
            <div className="flex flex-col items-center gap-1 shrink-0">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => editor?.chain().focus().setHorizontalRule().run()}
                  className={btnClass()}
                >
                  <Minus className="w-3.5 h-3.5" />
                  <span>Garis</span>
                </button>
                <button
                  type="button"
                  onClick={() => editor?.chain().focus().setPageBreak().run()}
                  title="Sisipkan Pemisah Halaman (Ctrl+Enter)"
                  className={btnClass()}
                >
                  <SeparatorHorizontal className="w-3.5 h-3.5" />
                  <span>Pemisah Halaman</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!activeDoc) return;
                    const nextEnabled = !(
                      activeDoc.headerFooter.enabled && activeDoc.headerFooter.showPageNumbers
                    );
                    void updateHeaderFooter(activeDoc.id, {
                      enabled:
                        nextEnabled ||
                        Boolean(
                          activeDoc.headerFooter.headerText || activeDoc.headerFooter.footerText,
                        ),
                      showPageNumbers: nextEnabled,
                      footerText:
                        nextEnabled && !activeDoc.headerFooter.footerText
                          ? 'Halaman {PAGE} dari {TOTAL}'
                          : activeDoc.headerFooter.footerText,
                    });
                    showToast(
                      'info',
                      nextEnabled
                        ? 'Nomor halaman {PAGE}/{TOTAL} diaktifkan pada footer.'
                        : 'Nomor halaman dinonaktifkan.',
                    );
                  }}
                  className={btnClass(
                    Boolean(
                      activeDoc?.headerFooter.enabled && activeDoc?.headerFooter.showPageNumbers,
                    ),
                  )}
                >
                  <Hash className="w-3.5 h-3.5" />
                  <span>No. Halaman</span>
                </button>
              </div>
              <span className="text-[10px] text-slate-400 dark:text-slate-500">Halaman</span>
            </div>
          </>
        )}

        {/* TAB: TATA LETAK */}
        {activeRibbonTab === 'tata_letak' && activeDoc && (
          <>
            <div className="flex flex-col items-center gap-1 pr-3 border-r border-slate-200 dark:border-slate-800 shrink-0">
              <div className="flex items-center gap-1">
                {(['A4', 'Letter', 'Legal'] as PageSize[]).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => void updatePageSetup(activeDoc.id, { size: sz })}
                    title={PAPER_DIMENSIONS[sz].label}
                    className={btnClass(activeDoc.pageSetup.size === sz)}
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>{sz}</span>
                  </button>
                ))}
              </div>
              <span className="text-[10px] text-slate-400 dark:text-slate-500">
                Ukuran Kertas
              </span>
            </div>

            <div className="flex flex-col items-center gap-1 pr-3 border-r border-slate-200 dark:border-slate-800 shrink-0">
              <div className="flex items-center gap-1">
                {(
                  [
                    { id: 'portrait', label: 'Potret' },
                    { id: 'landscape', label: 'Lanskap' },
                  ] as { id: PageOrientation; label: string }[]
                ).map((ori) => (
                  <button
                    key={ori.id}
                    type="button"
                    onClick={() =>
                      void updatePageSetup(activeDoc.id, { orientation: ori.id })
                    }
                    className={btnClass(activeDoc.pageSetup.orientation === ori.id)}
                  >
                    <span>{ori.label}</span>
                  </button>
                ))}
              </div>
              <span className="text-[10px] text-slate-400 dark:text-slate-500">Orientasi</span>
            </div>

            <div className="flex flex-col items-center gap-1 pr-3 border-r border-slate-200 dark:border-slate-800 shrink-0">
              <div className="flex items-center gap-1">
                {(['normal', 'narrow', 'wide'] as Exclude<PageMarginPreset, 'custom'>[]).map(
                  (m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => void updatePageSetup(activeDoc.id, { margins: m })}
                      title={MARGIN_PRESETS[m].description}
                      className={btnClass(activeDoc.pageSetup.margins === m)}
                    >
                      <span>{MARGIN_PRESETS[m].label}</span>
                    </button>
                  ),
                )}
                {activeDoc.pageSetup.margins === 'custom' && currentMargins && (
                  <span className="text-[11px] text-blue-700 dark:text-blue-400 px-1.5 tabular-nums">
                    Kustom ({(currentMargins.leftMm / 10).toFixed(1)} /{' '}
                    {(currentMargins.rightMm / 10).toFixed(1)} cm)
                  </span>
                )}
              </div>
              <span className="text-[10px] text-slate-400 dark:text-slate-500">Margin</span>
            </div>

            <div className="flex flex-col items-start gap-1 shrink-0">
              <div className="flex items-center gap-2">
                <label className="flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-200 cursor-pointer whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={activeDoc.headerFooter.enabled}
                    onChange={(e) =>
                      void updateHeaderFooter(activeDoc.id, {
                        enabled: e.target.checked,
                      })
                    }
                    className="accent-blue-700 rounded cursor-pointer"
                  />
                  <span>Header &amp; Footer</span>
                </label>

                {activeDoc.headerFooter.enabled && (
                  <>
                    <label className="flex items-center gap-1 text-xs text-slate-700 dark:text-slate-200 cursor-pointer whitespace-nowrap">
                      <input
                        type="checkbox"
                        checked={activeDoc.headerFooter.differentFirstPage}
                        onChange={(e) =>
                          void updateHeaderFooter(activeDoc.id, {
                            differentFirstPage: e.target.checked,
                          })
                        }
                        className="accent-blue-700 rounded cursor-pointer"
                      />
                      <span>Hal. 1 Berbeda</span>
                    </label>
                    <input
                      type="text"
                      value={activeDoc.headerFooter.headerText}
                      onChange={(e) =>
                        void updateHeaderFooter(activeDoc.id, {
                          headerText: e.target.value,
                        })
                      }
                      placeholder="Header ({PAGE}, {TOTAL})..."
                      className="h-7 w-36 px-2 text-xs rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-600"
                    />
                    <input
                      type="text"
                      value={activeDoc.headerFooter.footerText}
                      onChange={(e) =>
                        void updateHeaderFooter(activeDoc.id, {
                          footerText: e.target.value,
                        })
                      }
                      placeholder="Footer ({PAGE}, {TOTAL})..."
                      className="h-7 w-36 px-2 text-xs rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-600"
                    />
                  </>
                )}
              </div>
              <span className="text-[10px] text-slate-400 dark:text-slate-500">
                Header &amp; Footer (Klik ganda di halaman untuk edit langsung)
              </span>
            </div>
          </>
        )}

        {/* TAB: TINJAU */}
        {activeRibbonTab === 'tinjau' && (
          <>
            <div className="flex flex-col items-center gap-1 pr-3 border-r border-slate-200 dark:border-slate-800 shrink-0">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setFindReplaceOpen(true)}
                  className={btnClass()}
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>Cari &amp; Ganti (Ctrl+F)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMailMergeOpen(true)}
                  className={btnClass()}
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Mail Merge (CSV/Excel)</span>
                </button>
              </div>
              <span className="text-[10px] text-slate-400 dark:text-slate-500">
                Pencarian &amp; Otomasi
              </span>
            </div>

            <div className="flex flex-col items-start gap-1 shrink-0">
              <div className="flex items-center gap-3 h-7 text-xs text-slate-700 dark:text-slate-200 whitespace-nowrap">
                <span className="tabular-nums">
                  <strong className="font-semibold">{wordCount.toLocaleString('id-ID')}</strong> Kata
                </span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                <span className="tabular-nums">
                  <strong className="font-semibold">{charWithSpaces.toLocaleString('id-ID')}</strong> Karakter
                </span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                <span className="tabular-nums">
                  <strong className="font-semibold">{paragraphCount}</strong> Paragraf
                </span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                <span className="tabular-nums">
                  <strong className="font-semibold">{pageCount}</strong> Halaman
                </span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                <span className="tabular-nums">~{readingMinutes} menit baca</span>
                <button
                  type="button"
                  onClick={() => setStatsModalOpen(true)}
                  className={btnClass()}
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  <span>Statistik Lanjutan</span>
                </button>
              </div>
              <span className="text-[10px] text-slate-400 dark:text-slate-500">
                Statistik Dokumen
              </span>
            </div>
          </>
        )}

        {/* TAB: TAMPILAN */}
        {activeRibbonTab === 'tampilan' && (
          <>
            <div className="flex flex-col items-center gap-1 pr-3 border-r border-slate-200 dark:border-slate-800 shrink-0">
              <div className="flex items-center gap-1">
                {[50, 75, 100, 125, 150, 200].map((z) => (
                  <button
                    key={z}
                    type="button"
                    onClick={() => updateSettings({ zoom: z })}
                    className={`${btnClass(settings.zoom === z)} tabular-nums`}
                  >
                    {z}%
                  </button>
                ))}
              </div>
              <span className="text-[10px] text-slate-400 dark:text-slate-500">Zoom</span>
            </div>

            <div className="flex flex-col items-center gap-1 pr-3 border-r border-slate-200 dark:border-slate-800 shrink-0">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => updateSettings({ showRuler: !settings.showRuler })}
                  className={btnClass(settings.showRuler)}
                >
                  <RulerIcon className="w-3.5 h-3.5" />
                  <span>Penggaris ({settings.rulerUnit})</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateSettings({
                      theme: settings.theme === 'light' ? 'dark' : 'light',
                    })
                  }
                  className={btnClass(settings.theme === 'dark')}
                >
                  {settings.theme === 'dark' ? (
                    <Moon className="w-3.5 h-3.5" />
                  ) : (
                    <Sun className="w-3.5 h-3.5" />
                  )}
                  <span>{settings.theme === 'dark' ? 'Mode Gelap' : 'Mode Terang'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => updateSettings({ focusMode: true })}
                  className={btnClass(settings.focusMode)}
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>Mode Fokus</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateSettings({ typewriterMode: !settings.typewriterMode })
                  }
                  className={btnClass(settings.typewriterMode)}
                  title="Gulir otomatis agar baris kursor tetap di tengah layar"
                >
                  <Type className="w-3.5 h-3.5" />
                  <span>Mesin Tik</span>
                </button>
                <button
                  type="button"
                  onClick={() => updateSettings({ presentationMode: true })}
                  className={btnClass(settings.presentationMode)}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>{labels.presentationMode}</span>
                </button>
              </div>
              <span className="text-[10px] text-slate-400 dark:text-slate-500">
                Tampilan Area Kerja
              </span>
            </div>

            <div className="flex flex-col items-center gap-1 shrink-0">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setFileMenuOpen(true)}
                  className={btnClass()}
                >
                  <FilePlus2 className="w-3.5 h-3.5" />
                  <span>Templat &amp; Berkas</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCommandPaletteOpen(true)}
                  className={btnClass()}
                >
                  <Command className="w-3.5 h-3.5" />
                  <span>Palet (Ctrl+K)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  className={btnClass()}
                >
                  <Settings className="w-3.5 h-3.5" />
                  <span>{labels.settings}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFindReplaceOpen(true)}
                  className={btnClass()}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Cari Teks</span>
                </button>
              </div>
              <span className="text-[10px] text-slate-400 dark:text-slate-500">Akses Cepat</span>
            </div>
          </>
        )}
      </div>

      {openPopover && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setOpenPopover(null)}
          aria-hidden="true"
        />
      )}
    </div>
  );
}

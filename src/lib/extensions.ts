import { Extension, Node, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import { TextStyle, Color, FontFamily, FontSize } from '@tiptap/extension-text-style';
import Highlight from '@tiptap/extension-highlight';
import TextAlign from '@tiptap/extension-text-align';
import { Table, TableRow, TableCell, TableHeader } from '@tiptap/extension-table';
import Image from '@tiptap/extension-image';
import Link from '@tiptap/extension-link';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import Subscript from '@tiptap/extension-subscript';
import Superscript from '@tiptap/extension-superscript';
import CharacterCount from '@tiptap/extension-character-count';
import Placeholder from '@tiptap/extension-placeholder';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import { ChartNodeView, type ChartDataset } from '../components/nodes/ChartNodeView';
import { ImageNodeView } from '../components/nodes/ImageNodeView';
import { MathNodeView } from '../components/nodes/MathNodeView';
import { NoteRefNodeView } from '../components/nodes/NoteRefNodeView';
import { ShapeNodeView, type ShapeKind } from '../components/nodes/ShapeNodeView';
import { TocNodeView } from '../components/nodes/TocNodeView';
import { createPaginationPlugin, getPageNumberForPos, type PaginationMetrics } from './pagination';
import type { TableThemeId, TocItem } from '../types/document';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    paragraphFormatting: {
      increaseIndent: () => ReturnType;
      decreaseIndent: () => ReturnType;
      setParagraphLineHeight: (lineHeight: string) => ReturnType;
      setFirstLineIndent: (px: number) => ReturnType;
      setHangingIndent: (px: number) => ReturnType;
    };
    pageBreak: {
      setPageBreak: () => ReturnType;
    };
    searchHighlight: {
      setSearchHighlights: (ranges: { from: number; to: number }[], activeIndex: number) => ReturnType;
      clearSearchHighlights: () => ReturnType;
    };
    tableEnhancements: {
      setTableTheme: (theme: TableThemeId) => ReturnType;
      setTableBorders: (opts: { borderStyle?: string; borderWidth?: string; borderColor?: string }) => ReturnType;
      setCellBackground: (color: string | null) => ReturnType;
      setCellVerticalAlign: (align: 'top' | 'middle' | 'bottom') => ReturnType;
    };
    tocBlock: {
      insertToc: () => ReturnType;
    };
    notes: {
      insertFootnote: (noteText?: string) => ReturnType;
      insertEndnote: (noteText?: string) => ReturnType;
    };
    shapeBox: {
      insertShape: (shapeType: ShapeKind) => ReturnType;
    };
    mathNodes: {
      insertMath: (latex: string, displayMode?: boolean) => ReturnType;
    };
    chartBlock: {
      insertChart: (opts: {
        chartType: 'bar' | 'line' | 'pie';
        title: string;
        labels: string[];
        datasets: ChartDataset[];
      }) => ReturnType;
    };
  }
}

export const ParagraphFormatting = Extension.create({
  name: 'paragraphFormatting',

  addGlobalAttributes() {
    return [
      {
        types: ['paragraph', 'heading'],
        attributes: {
          indent: {
            default: 0,
            parseHTML: (element) => {
              const attr = element.getAttribute('data-indent');
              if (attr) return parseInt(attr, 10) || 0;
              return 0;
            },
            renderHTML: (attributes) => {
              if (!attributes.indent || attributes.indent <= 0) return {};
              return {
                'data-indent': String(attributes.indent),
                style: `margin-left: ${attributes.indent * 24}px`,
              };
            },
          },
          firstLineIndent: {
            default: 0,
            parseHTML: (element) => {
              const attr = element.getAttribute('data-first-indent');
              return attr ? parseInt(attr, 10) || 0 : 0;
            },
            renderHTML: (attributes) => {
              const val = Number(attributes.firstLineIndent || 0);
              if (!val) return {};
              return {
                'data-first-indent': String(val),
                style: `text-indent: ${val}px`,
              };
            },
          },
          hangingIndent: {
            default: 0,
            parseHTML: (element) => {
              const attr = element.getAttribute('data-hanging-indent');
              return attr ? parseInt(attr, 10) || 0 : 0;
            },
            renderHTML: (attributes) => {
              const val = Number(attributes.hangingIndent || 0);
              if (!val || val <= 0) return {};
              return {
                'data-hanging-indent': String(val),
                style: `padding-left: ${val}px; text-indent: -${val}px`,
              };
            },
          },
          lineHeight: {
            default: null,
            parseHTML: (element) => element.style.lineHeight || null,
            renderHTML: (attributes) => {
              if (!attributes.lineHeight) return {};
              return {
                style: `line-height: ${attributes.lineHeight}`,
              };
            },
          },
        },
      },
    ];
  },

  addCommands() {
    return {
      increaseIndent:
        () =>
        ({ state, tr, dispatch }) => {
          const { from, to } = state.selection;
          let changed = false;
          state.doc.nodesBetween(from, to, (node, pos) => {
            if (node.type.name === 'paragraph' || node.type.name === 'heading') {
              const current = Number(node.attrs.indent || 0);
              const next = Math.min(current + 1, 8);
              if (next !== current) {
                tr.setNodeMarkup(pos, undefined, { ...node.attrs, indent: next });
                changed = true;
              }
            }
          });
          if (changed && dispatch) dispatch(tr);
          return changed;
        },
      decreaseIndent:
        () =>
        ({ state, tr, dispatch }) => {
          const { from, to } = state.selection;
          let changed = false;
          state.doc.nodesBetween(from, to, (node, pos) => {
            if (node.type.name === 'paragraph' || node.type.name === 'heading') {
              const current = Number(node.attrs.indent || 0);
              const next = Math.max(current - 1, 0);
              if (next !== current) {
                tr.setNodeMarkup(pos, undefined, { ...node.attrs, indent: next });
                changed = true;
              }
            }
          });
          if (changed && dispatch) dispatch(tr);
          return changed;
        },
      setParagraphLineHeight:
        (lineHeight: string) =>
        ({ state, tr, dispatch }) => {
          const { from, to } = state.selection;
          let changed = false;
          state.doc.nodesBetween(from, to, (node, pos) => {
            if (node.type.name === 'paragraph' || node.type.name === 'heading') {
              tr.setNodeMarkup(pos, undefined, { ...node.attrs, lineHeight });
              changed = true;
            }
          });
          if (changed && dispatch) dispatch(tr);
          return changed;
        },
      setFirstLineIndent:
        (px: number) =>
        ({ state, tr, dispatch }) => {
          const { from, to } = state.selection;
          let changed = false;
          state.doc.nodesBetween(from, to, (node, pos) => {
            if (node.type.name === 'paragraph' || node.type.name === 'heading') {
              tr.setNodeMarkup(pos, undefined, {
                ...node.attrs,
                firstLineIndent: Math.max(0, Math.round(px)),
                hangingIndent: 0,
              });
              changed = true;
            }
          });
          if (changed && dispatch) dispatch(tr);
          return changed;
        },
      setHangingIndent:
        (px: number) =>
        ({ state, tr, dispatch }) => {
          const { from, to } = state.selection;
          let changed = false;
          state.doc.nodesBetween(from, to, (node, pos) => {
            if (node.type.name === 'paragraph' || node.type.name === 'heading') {
              tr.setNodeMarkup(pos, undefined, {
                ...node.attrs,
                hangingIndent: Math.max(0, Math.round(px)),
                firstLineIndent: 0,
              });
              changed = true;
            }
          });
          if (changed && dispatch) dispatch(tr);
          return changed;
        },
    };
  },
});

export const CustomTable = Table.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      tableTheme: {
        default: 'classic',
        parseHTML: (el) => el.getAttribute('data-table-theme') || 'classic',
        renderHTML: (attrs) => ({
          'data-table-theme': attrs.tableTheme || 'classic',
        }),
      },
      borderStyle: {
        default: 'solid',
        parseHTML: (el) => el.getAttribute('data-border-style') || 'solid',
        renderHTML: (attrs) => ({
          'data-border-style': attrs.borderStyle || 'solid',
        }),
      },
      borderWidth: {
        default: '1px',
        parseHTML: (el) => el.getAttribute('data-border-width') || '1px',
        renderHTML: (attrs) => ({
          'data-border-width': attrs.borderWidth || '1px',
          style: `--table-border-width: ${attrs.borderWidth || '1px'}`,
        }),
      },
      borderColor: {
        default: null,
        parseHTML: (el) => el.getAttribute('data-border-color') || null,
        renderHTML: (attrs) =>
          attrs.borderColor ? { 'data-border-color': attrs.borderColor } : {},
      },
    };
  },

  addCommands() {
    return {
      ...this.parent?.(),
      setTableTheme:
        (theme: TableThemeId) =>
        ({ state, tr, dispatch }) => {
          const { $from } = state.selection;
          for (let d = $from.depth; d > 0; d--) {
            const node = $from.node(d);
            if (node.type.name === 'table') {
              const pos = $from.before(d);
              tr.setNodeMarkup(pos, undefined, { ...node.attrs, tableTheme: theme });
              if (dispatch) dispatch(tr);
              return true;
            }
          }
          return false;
        },
      setTableBorders:
        (opts) =>
        ({ state, tr, dispatch }) => {
          const { $from } = state.selection;
          for (let d = $from.depth; d > 0; d--) {
            const node = $from.node(d);
            if (node.type.name === 'table') {
              const pos = $from.before(d);
              tr.setNodeMarkup(pos, undefined, { ...node.attrs, ...opts });
              if (dispatch) dispatch(tr);
              return true;
            }
          }
          return false;
        },
      setCellBackground:
        (color: string | null) =>
        ({ chain }) =>
          chain().setCellAttribute('backgroundColor', color).run(),
      setCellVerticalAlign:
        (align: 'top' | 'middle' | 'bottom') =>
        ({ chain }) =>
          chain().setCellAttribute('verticalAlign', align).run(),
    };
  },
});

const cellExtraAttrs = {
  backgroundColor: {
    default: null as string | null,
    parseHTML: (el: HTMLElement) => el.style.backgroundColor || null,
    renderHTML: (attrs: Record<string, unknown>) =>
      attrs.backgroundColor ? { style: `background-color: ${attrs.backgroundColor}` } : {},
  },
  verticalAlign: {
    default: 'top',
    parseHTML: (el: HTMLElement) => el.style.verticalAlign || 'top',
    renderHTML: (attrs: Record<string, unknown>) =>
      attrs.verticalAlign && attrs.verticalAlign !== 'top'
        ? { style: `vertical-align: ${attrs.verticalAlign}` }
        : {},
  },
};

export const CustomTableCell = TableCell.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      ...cellExtraAttrs,
    };
  },
});

export const CustomTableHeader = TableHeader.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      ...cellExtraAttrs,
    };
  },
});

export const CustomImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      width: {
        default: null,
        parseHTML: (el) => {
          const w = el.getAttribute('data-width') || el.style.width;
          return w ? parseInt(w, 10) || null : null;
        },
        renderHTML: (attrs) =>
          attrs.width ? { 'data-width': String(attrs.width), style: `width: ${attrs.width}px` } : {},
      },
      rotation: {
        default: 0,
        parseHTML: (el) => parseInt(el.getAttribute('data-rotation') || '0', 10) || 0,
        renderHTML: (attrs) =>
          attrs.rotation ? { 'data-rotation': String(attrs.rotation) } : {},
      },
      wrap: {
        default: 'inline',
        parseHTML: (el) => el.getAttribute('data-wrap') || 'inline',
        renderHTML: (attrs) => ({ 'data-wrap': attrs.wrap || 'inline' }),
      },
      caption: {
        default: '',
        parseHTML: (el) => el.getAttribute('data-caption') || '',
        renderHTML: (attrs) =>
          attrs.caption ? { 'data-caption': attrs.caption } : {},
      },
    };
  },

  addNodeView() {
    return ReactNodeViewRenderer(ImageNodeView);
  },
});

export const TocBlock = Node.create({
  name: 'tocBlock',
  group: 'block',
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      items: {
        default: [] as TocItem[],
        parseHTML: (el) => {
          const raw = el.getAttribute('data-items');
          if (!raw) return [];
          try {
            return JSON.parse(raw) as TocItem[];
          } catch {
            return [];
          }
        },
        renderHTML: (attrs) => ({
          'data-type': 'toc-block',
          'data-items': JSON.stringify(attrs.items || []),
        }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="toc-block"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-type': 'toc-block' })];
  },

  addNodeView() {
    return ReactNodeViewRenderer(TocNodeView);
  },

  addCommands() {
    return {
      insertToc:
        () =>
        ({ state, chain }) => {
          const items: TocItem[] = [];
          state.doc.descendants((child, pos) => {
            if (child.type.name === 'heading') {
              const level = Number(child.attrs.level || 1) as 1 | 2 | 3;
              const text = child.textContent.trim();
              if (text && level >= 1 && level <= 3) {
                items.push({
                  id: `toc-${pos}`,
                  level,
                  text,
                  page: getPageNumberForPos(state, pos),
                  pos,
                });
              }
            }
          });
          return chain()
            .insertContent([{ type: this.name, attrs: { items } }, { type: 'paragraph' }])
            .run();
        },
    };
  },
});

export const FootnoteRef = Node.create({
  name: 'footnoteRef',
  group: 'inline',
  inline: true,
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      id: {
        default: '',
        parseHTML: (el) => el.getAttribute('data-id') || '',
        renderHTML: (attrs) => ({ 'data-id': attrs.id }),
      },
      noteText: {
        default: 'Catatan kaki baru',
        parseHTML: (el) => el.getAttribute('data-note') || '',
        renderHTML: (attrs) => ({ 'data-note': attrs.noteText }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'sup[data-type="footnote-ref"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'sup',
      mergeAttributes(HTMLAttributes, {
        'data-type': 'footnote-ref',
        class: 'lokaldoc-footnote-ref',
      }),
      '*',
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(NoteRefNodeView);
  },

  addCommands() {
    return {
      insertFootnote:
        (noteText = 'Catatan kaki') =>
        ({ chain }) =>
          chain()
            .insertContent({
              type: 'footnoteRef',
              attrs: {
                id: `fn_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                noteText,
              },
            })
            .run(),
      insertEndnote:
        (noteText = 'Catatan akhir') =>
        ({ chain }) =>
          chain()
            .insertContent({
              type: 'endnoteRef',
              attrs: {
                id: `en_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                noteText,
              },
            })
            .run(),
    };
  },
});

export const EndnoteRef = Node.create({
  name: 'endnoteRef',
  group: 'inline',
  inline: true,
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      id: {
        default: '',
        parseHTML: (el) => el.getAttribute('data-id') || '',
        renderHTML: (attrs) => ({ 'data-id': attrs.id }),
      },
      noteText: {
        default: 'Catatan akhir baru',
        parseHTML: (el) => el.getAttribute('data-note') || '',
        renderHTML: (attrs) => ({ 'data-note': attrs.noteText }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'sup[data-type="endnote-ref"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'sup',
      mergeAttributes(HTMLAttributes, {
        'data-type': 'endnote-ref',
        class: 'lokaldoc-endnote-ref',
      }),
      '†',
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(NoteRefNodeView);
  },
});

export const ShapeBox = Node.create({
  name: 'shapeBox',
  group: 'block',
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      shapeType: {
        default: 'rect' as ShapeKind,
        parseHTML: (el) => (el.getAttribute('data-shape') as ShapeKind) || 'rect',
        renderHTML: (attrs) => ({ 'data-shape': attrs.shapeType || 'rect' }),
      },
      width: {
        default: 220,
        parseHTML: (el) => parseInt(el.getAttribute('data-width') || '220', 10) || 220,
        renderHTML: (attrs) => ({ 'data-width': String(attrs.width || 220) }),
      },
      height: {
        default: 100,
        parseHTML: (el) => parseInt(el.getAttribute('data-height') || '100', 10) || 100,
        renderHTML: (attrs) => ({ 'data-height': String(attrs.height || 100) }),
      },
      offsetX: {
        default: 0,
        parseHTML: (el) => parseInt(el.getAttribute('data-x') || '0', 10) || 0,
        renderHTML: (attrs) => ({ 'data-x': String(attrs.offsetX || 0) }),
      },
      offsetY: {
        default: 0,
        parseHTML: (el) => parseInt(el.getAttribute('data-y') || '0', 10) || 0,
        renderHTML: (attrs) => ({ 'data-y': String(attrs.offsetY || 0) }),
      },
      fillColor: {
        default: '#eff6ff',
        parseHTML: (el) => el.getAttribute('data-fill') || '#eff6ff',
        renderHTML: (attrs) => ({ 'data-fill': attrs.fillColor || '#eff6ff' }),
      },
      strokeColor: {
        default: '#1d4ed8',
        parseHTML: (el) => el.getAttribute('data-stroke') || '#1d4ed8',
        renderHTML: (attrs) => ({ 'data-stroke': attrs.strokeColor || '#1d4ed8' }),
      },
      text: {
        default: '',
        parseHTML: (el) => el.getAttribute('data-text') || '',
        renderHTML: (attrs) => ({ 'data-text': attrs.text || '' }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="shape-box"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-type': 'shape-box' })];
  },

  addNodeView() {
    return ReactNodeViewRenderer(ShapeNodeView);
  },

  addCommands() {
    return {
      insertShape:
        (shapeType: ShapeKind) =>
        ({ chain }) =>
          chain()
            .insertContent([
              {
                type: 'shapeBox',
                attrs: {
                  shapeType,
                  width: shapeType === 'circle' ? 140 : 220,
                  height: shapeType === 'line' ? 32 : shapeType === 'circle' ? 140 : 100,
                  fillColor: shapeType === 'textbox' ? '#ffffff' : '#eff6ff',
                  strokeColor: '#1d4ed8',
                  text: shapeType === 'textbox' ? 'Kotak Teks' : '',
                },
              },
              { type: 'paragraph' },
            ])
            .run(),
    };
  },
});

const mathAttrs = {
  latex: {
    default: 'E = mc^2',
    parseHTML: (el: HTMLElement) => el.getAttribute('data-latex') || 'E = mc^2',
    renderHTML: (attrs: Record<string, unknown>) => ({ 'data-latex': attrs.latex }),
  },
  displayMode: {
    default: false,
    parseHTML: (el: HTMLElement) => el.getAttribute('data-display') === 'true',
    renderHTML: (attrs: Record<string, unknown>) => ({
      'data-display': attrs.displayMode ? 'true' : 'false',
    }),
  },
};

export const MathInline = Node.create({
  name: 'mathInline',
  group: 'inline',
  inline: true,
  atom: true,
  selectable: true,

  addAttributes() {
    return mathAttrs;
  },

  parseHTML() {
    return [{ tag: 'span[data-type="math-inline"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['span', mergeAttributes(HTMLAttributes, { 'data-type': 'math-inline' })];
  },

  addNodeView() {
    return ReactNodeViewRenderer(MathNodeView);
  },

  addCommands() {
    return {
      insertMath:
        (latex: string, displayMode = false) =>
        ({ chain }) => {
          if (displayMode) {
            return chain()
              .insertContent([
                { type: 'mathBlock', attrs: { latex, displayMode: true } },
                { type: 'paragraph' },
              ])
              .run();
          }
          return chain()
            .insertContent({ type: 'mathInline', attrs: { latex, displayMode: false } })
            .run();
        },
    };
  },
});

export const MathBlock = Node.create({
  name: 'mathBlock',
  group: 'block',
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      ...mathAttrs,
      displayMode: {
        ...mathAttrs.displayMode,
        default: true,
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="math-block"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-type': 'math-block' })];
  },

  addNodeView() {
    return ReactNodeViewRenderer(MathNodeView);
  },
});

export const ChartBlock = Node.create({
  name: 'chartBlock',
  group: 'block',
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      chartType: {
        default: 'bar',
        parseHTML: (el) => el.getAttribute('data-chart-type') || 'bar',
        renderHTML: (attrs) => ({ 'data-chart-type': attrs.chartType || 'bar' }),
      },
      title: {
        default: 'Grafik Data',
        parseHTML: (el) => el.getAttribute('data-title') || 'Grafik Data',
        renderHTML: (attrs) => ({ 'data-title': attrs.title || '' }),
      },
      labels: {
        default: ['Q1', 'Q2', 'Q3', 'Q4'],
        parseHTML: (el) => {
          try {
            return JSON.parse(el.getAttribute('data-labels') || '[]') as string[];
          } catch {
            return ['Q1', 'Q2', 'Q3', 'Q4'];
          }
        },
        renderHTML: (attrs) => ({ 'data-labels': JSON.stringify(attrs.labels || []) }),
      },
      datasets: {
        default: [{ label: 'Seri 1', data: [40, 65, 58, 82], color: '#1d4ed8' }],
        parseHTML: (el) => {
          try {
            return JSON.parse(el.getAttribute('data-datasets') || '[]') as ChartDataset[];
          } catch {
            return [];
          }
        },
        renderHTML: (attrs) => ({ 'data-datasets': JSON.stringify(attrs.datasets || []) }),
      },
      width: {
        default: 520,
        parseHTML: (el) => parseInt(el.getAttribute('data-width') || '520', 10) || 520,
        renderHTML: (attrs) => ({ 'data-width': String(attrs.width || 520) }),
      },
      height: {
        default: 260,
        parseHTML: (el) => parseInt(el.getAttribute('data-height') || '260', 10) || 260,
        renderHTML: (attrs) => ({ 'data-height': String(attrs.height || 260) }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="chart-block"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-type': 'chart-block' })];
  },

  addNodeView() {
    return ReactNodeViewRenderer(ChartNodeView);
  },

  addCommands() {
    return {
      insertChart:
        (opts) =>
        ({ chain }) =>
          chain()
            .insertContent([
              { type: 'chartBlock', attrs: { ...opts, width: 520, height: 260 } },
              { type: 'paragraph' },
            ])
            .run(),
    };
  },
});

export const PageBreak = Node.create({
  name: 'pageBreak',
  group: 'block',
  atom: true,
  selectable: true,

  parseHTML() {
    return [{ tag: 'div[data-type="page-break"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-type': 'page-break',
        class: 'lokaldoc-page-break',
        contenteditable: 'false',
      }),
      ['span', {}, 'Pemisah Halaman'],
    ];
  },

  addCommands() {
    return {
      setPageBreak:
        () =>
        ({ chain }) => {
          return chain()
            .insertContent([{ type: this.name }, { type: 'paragraph' }])
            .run();
        },
    };
  },

  addKeyboardShortcuts() {
    return {
      'Mod-Enter': () => this.editor.commands.setPageBreak(),
    };
  },
});

const searchHighlightPluginKey = new PluginKey('searchHighlight');

export const SearchHighlight = Extension.create({
  name: 'searchHighlight',

  addCommands() {
    return {
      setSearchHighlights:
        (ranges: { from: number; to: number }[], activeIndex: number) =>
        ({ tr, dispatch }) => {
          if (dispatch) {
            tr.setMeta(searchHighlightPluginKey, { ranges, activeIndex });
            dispatch(tr);
          }
          return true;
        },
      clearSearchHighlights:
        () =>
        ({ tr, dispatch }) => {
          if (dispatch) {
            tr.setMeta(searchHighlightPluginKey, { ranges: [], activeIndex: -1 });
            dispatch(tr);
          }
          return true;
        },
    };
  },

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: searchHighlightPluginKey,
        state: {
          init: () => DecorationSet.empty,
          apply(tr, oldSet) {
            const meta = tr.getMeta(searchHighlightPluginKey);
            if (meta) {
              const { ranges, activeIndex } = meta as {
                ranges: { from: number; to: number }[];
                activeIndex: number;
              };
              if (!ranges || ranges.length === 0) {
                return DecorationSet.empty;
              }
              const decos = ranges
                .filter((r) => r.from >= 0 && r.to <= tr.doc.content.size && r.from < r.to)
                .map((r, idx) =>
                  Decoration.inline(r.from, r.to, {
                    style:
                      idx === activeIndex
                        ? 'background-color: #f97316; color: #ffffff; border-radius: 2px;'
                        : 'background-color: #fde047; color: #111827; border-radius: 2px;',
                  }),
                );
              return DecorationSet.create(tr.doc, decos);
            }
            if (tr.docChanged) {
              return oldSet.map(tr.mapping, tr.doc);
            }
            return oldSet;
          },
        },
        props: {
          decorations(state) {
            return this.getState(state);
          },
        },
      }),
    ];
  },
});

export interface AutocorrectConfig {
  autocorrectEnabled: boolean;
  smartQuotesEnabled: boolean;
  entries: { shortcut: string; expansion: string }[];
}

export function createAutocorrectExtension(getConfig: () => AutocorrectConfig) {
  return Extension.create({
    name: 'autocorrectAndSmartQuotes',
    addProseMirrorPlugins() {
      return [
        new Plugin({
          props: {
            handleTextInput(view, from, to, text) {
              const cfg = getConfig();

              // Smart quotes on " or '
              if (cfg.smartQuotesEnabled && (text === '"' || text === "'")) {
                const prevChar =
                  from > 1 ? view.state.doc.textBetween(from - 1, from, '\n', '\n') : '';
                const isOpening = !prevChar || /[\s(\[{«“‘\n]/.test(prevChar);
                const replacement =
                  text === '"' ? (isOpening ? '“' : '”') : isOpening ? '‘' : '’';
                view.dispatch(view.state.tr.insertText(replacement, from, to));
                return true;
              }

              // Autocorrect / Autotext expansion on space
              if (cfg.autocorrectEnabled && text === ' ' && from === to && cfg.entries.length > 0) {
                const $from = view.state.doc.resolve(from);
                const textBefore = $from.parent.textBetween(
                  0,
                  $from.parentOffset,
                  undefined,
                  '\ufffc',
                );
                const match = textBefore.match(/(?:^|\s)([^\s]+)$/);
                if (match && match[1]) {
                  const token = match[1];
                  const found = cfg.entries.find((e) =>
                    /^[a-zA-Z0-9]+$/.test(e.shortcut)
                      ? e.shortcut.toLowerCase() === token.toLowerCase()
                      : e.shortcut === token,
                  );
                  if (found) {
                    const startPos = from - token.length;
                    const tr = view.state.tr.insertText(`${found.expansion} `, startPos, to);
                    view.dispatch(tr);
                    return true;
                  }
                }
              }

              return false;
            },
          },
        }),
      ];
    },
  });
}

export function captureFormatFromEditor(editor: {
  getAttributes: (name: string) => Record<string, unknown>;
  isActive: (name: string) => boolean;
}) {
  const ts = editor.getAttributes('textStyle') || {};
  const hl = editor.getAttributes('highlight') || {};
  return {
    fontFamily: (ts.fontFamily as string | undefined) || null,
    fontSize: (ts.fontSize as string | undefined) || null,
    color: (ts.color as string | undefined) || null,
    highlight: (hl.color as string | undefined) || null,
    bold: editor.isActive('bold'),
    italic: editor.isActive('italic'),
    underline: editor.isActive('underline'),
    strike: editor.isActive('strike'),
  };
}

export function applyFormatToEditor(
  editor: import('@tiptap/react').Editor,
  style: ReturnType<typeof captureFormatFromEditor>,
) {
  const chain = editor.chain().focus();
  if (style.fontFamily) chain.setFontFamily(style.fontFamily);
  else chain.unsetFontFamily();
  if (style.fontSize) chain.setFontSize(style.fontSize);
  else chain.unsetFontSize();
  if (style.color) chain.setColor(style.color);
  else chain.unsetColor();
  if (style.highlight) chain.setHighlight({ color: style.highlight });
  else chain.unsetHighlight();

  if (style.bold) chain.setBold();
  else chain.unsetBold();
  if (style.italic) chain.setItalic();
  else chain.unsetItalic();
  if (style.underline) chain.setUnderline();
  else chain.unsetUnderline();
  if (style.strike) chain.setStrike();
  else chain.unsetStrike();
  chain.run();
}

export function createPaginationExtension(getMetrics: () => PaginationMetrics) {
  return Extension.create({
    name: 'lokaldocPagination',
    addProseMirrorPlugins() {
      return [createPaginationPlugin(getMetrics)];
    },
  });
}

export function createEditorExtensions(
  getMetrics: () => PaginationMetrics,
  getAutocorrect?: () => AutocorrectConfig,
) {
  return [
    StarterKit.configure({
      heading: { levels: [1, 2, 3] },
      underline: false,
      link: false,
    }),
    Underline,
    TextStyle,
    Color,
    FontFamily,
    FontSize,
    Highlight.configure({ multicolor: true }),
    TextAlign.configure({
      types: ['heading', 'paragraph'],
    }),
    CustomTable.configure({
      resizable: true,
    }),
    TableRow,
    CustomTableHeader,
    CustomTableCell,
    CustomImage.configure({
      inline: false,
      allowBase64: true,
    }),
    Link.configure({
      openOnClick: false,
      autolink: true,
      HTMLAttributes: {
        rel: 'noopener noreferrer',
      },
    }),
    TaskList,
    TaskItem.configure({
      nested: true,
    }),
    Subscript,
    Superscript,
    CharacterCount,
    Placeholder.configure({
      placeholder: 'Mulai mengetik dokumen Anda di sini...',
    }),
    ParagraphFormatting,
    PageBreak,
    TocBlock,
    FootnoteRef,
    EndnoteRef,
    ShapeBox,
    MathInline,
    MathBlock,
    ChartBlock,
    SearchHighlight,
    createAutocorrectExtension(
      getAutocorrect ||
        (() => ({ autocorrectEnabled: false, smartQuotesEnabled: false, entries: [] })),
    ),
    createPaginationExtension(getMetrics),
  ];
}

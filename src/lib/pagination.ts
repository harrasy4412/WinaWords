import { Plugin, PluginKey, type EditorState } from '@tiptap/pm/state';
import { Decoration, DecorationSet, type EditorView } from '@tiptap/pm/view';
import type { HeaderFooterConfig } from '../types/document';

export interface PageBreakItem {
  pos: number;
  spacerHeight: number;
  endedPage: number;
}

export interface PaginationPluginState {
  breaks: PageBreakItem[];
  totalPages: number;
}

export interface PaginationMetrics {
  pageWidthPx: number;
  pageHeightPx: number;
  topMarginPx: number;
  bottomMarginPx: number;
  leftMarginPx: number;
  rightMarginPx: number;
  gapPx: number;
  headerFooter: HeaderFooterConfig;
  onEditHeaderFooter?: (pageNum: number, area: 'header' | 'footer') => void;
}

export const paginationPluginKey = new PluginKey<PaginationPluginState>('lokaldocPagination');

function formatTokens(text: string, page: number, total: number): string {
  return text
    .replace(/\{PAGE\}/gi, String(page))
    .replace(/\{TOTAL\}/gi, String(total));
}

function getHeaderTextForPage(hf: HeaderFooterConfig, pageNum: number, totalPages: number): string {
  if (!hf.enabled) return '';
  const raw =
    hf.differentFirstPage && pageNum === 1 ? hf.firstPageHeaderText : hf.headerText;
  return formatTokens(raw || '', pageNum, totalPages);
}

function getFooterTextForPage(hf: HeaderFooterConfig, pageNum: number, totalPages: number): string {
  if (!hf.enabled) return '';
  const raw =
    hf.differentFirstPage && pageNum === 1 ? hf.firstPageFooterText : hf.footerText;
  if (raw && raw.trim()) {
    return formatTokens(raw, pageNum, totalPages);
  }
  if (hf.showPageNumbers && !(hf.differentFirstPage && pageNum === 1)) {
    return `Halaman ${pageNum} dari ${totalPages}`;
  }
  return '';
}

function buildBreakWidget(
  item: PageBreakItem,
  totalPages: number,
  metrics: PaginationMetrics,
): HTMLElement {
  const {
    topMarginPx,
    bottomMarginPx,
    leftMarginPx,
    rightMarginPx,
    gapPx,
    headerFooter,
    onEditHeaderFooter,
  } = metrics;

  const nextPage = item.endedPage + 1;
  const wrapper = document.createElement('div');
  wrapper.className = 'lokaldoc-page-spacer no-print';
  wrapper.setAttribute('contenteditable', 'false');
  wrapper.style.height = `${item.spacerHeight}px`;

  const fillerBeforeFooter = Math.max(0, item.spacerHeight - bottomMarginPx - gapPx - topMarginPx);

  // Top filler inside ended page
  const topFiller = document.createElement('div');
  topFiller.style.height = `${fillerBeforeFooter}px`;
  wrapper.appendChild(topFiller);

  // Footer zone of endedPage (inside bottomMarginPx)
  const footerZone = document.createElement('div');
  footerZone.style.height = `${bottomMarginPx}px`;
  footerZone.style.paddingLeft = `${leftMarginPx}px`;
  footerZone.style.paddingRight = `${rightMarginPx}px`;
  footerZone.className =
    'flex items-center justify-between text-[9.5pt] text-slate-500 cursor-pointer hover:bg-blue-50/40 transition-colors border-t border-transparent hover:border-blue-200';
  footerZone.title = `Klik ganda untuk menyunting footer halaman ${item.endedPage}`;
  const footerText = getFooterTextForPage(headerFooter, item.endedPage, totalPages);
  const footerSpan = document.createElement('span');
  footerSpan.className = 'truncate';
  footerSpan.textContent = footerText;
  const footerHint = document.createElement('span');
  footerHint.className = 'text-[10px] text-slate-400 tabular-nums shrink-0';
  footerHint.textContent = !headerFooter.enabled ? `Hal. ${item.endedPage}` : '';
  footerZone.appendChild(footerSpan);
  footerZone.appendChild(footerHint);
  footerZone.ondblclick = (e) => {
    e.stopPropagation();
    onEditHeaderFooter?.(item.endedPage, 'footer');
  };
  wrapper.appendChild(footerZone);

  // Workspace gray gap between pages
  const gap = document.createElement('div');
  gap.style.height = `${gapPx}px`;
  gap.className =
    'bg-slate-200/90 dark:bg-slate-950 border-y border-slate-300/80 dark:border-slate-800 w-full shrink-0';
  wrapper.appendChild(gap);

  // Header zone of nextPage (inside topMarginPx)
  const headerZone = document.createElement('div');
  headerZone.style.height = `${topMarginPx}px`;
  headerZone.style.paddingLeft = `${leftMarginPx}px`;
  headerZone.style.paddingRight = `${rightMarginPx}px`;
  headerZone.className =
    'flex items-center justify-between text-[9.5pt] text-slate-500 cursor-pointer hover:bg-blue-50/40 transition-colors border-b border-transparent hover:border-blue-200';
  headerZone.title = `Klik ganda untuk menyunting header halaman ${nextPage}`;
  const headerText = getHeaderTextForPage(headerFooter, nextPage, totalPages);
  const headerSpan = document.createElement('span');
  headerSpan.className = 'truncate';
  headerSpan.textContent = headerText;
  headerZone.appendChild(headerSpan);
  headerZone.ondblclick = (e) => {
    e.stopPropagation();
    onEditHeaderFooter?.(nextPage, 'header');
  };
  wrapper.appendChild(headerZone);

  return wrapper;
}

export function createPaginationPlugin(getMetrics: () => PaginationMetrics) {
  let scheduled = false;

  const measureAndDispatch = (view: EditorView) => {
    if (view.isDestroyed) return;
    const metrics = getMetrics();
    const { pageHeightPx, topMarginPx, bottomMarginPx, gapPx } = metrics;
    const bodyHeightPx = Math.max(120, pageHeightPx - topMarginPx - bottomMarginPx);
    const nonBodyGapPx = bottomMarginPx + gapPx + topMarginPx;

    const childNodes: { pos: number; height: number; isExplicitBreak: boolean }[] = [];
    const { doc } = view.state;

    doc.forEach((node, offset) => {
      const dom = view.nodeDOM(offset);
      let height = 24;
      if (dom instanceof HTMLElement) {
        const rect = dom.getBoundingClientRect();
        const style = window.getComputedStyle(dom);
        const mt = parseFloat(style.marginTop) || 0;
        const mb = parseFloat(style.marginBottom) || 0;
        // Scale back if parent paper is CSS-transformed
        const paperEl = view.dom.closest('.print-paper-sheet') as HTMLElement | null;
        let zoomFactor = 1;
        if (paperEl) {
          const cssWidth = paperEl.offsetWidth;
          const visualWidth = paperEl.getBoundingClientRect().width;
          if (cssWidth > 0 && visualWidth > 0) {
            zoomFactor = visualWidth / cssWidth;
          }
        }
        height = Math.max(8, (rect.height + mt + mb) / zoomFactor);
      }
      childNodes.push({
        pos: offset,
        height,
        isExplicitBreak: node.type.name === 'pageBreak',
      });
    });

    const newBreaks: PageBreakItem[] = [];
    let yInPage = 0;
    let currentPage = 1;

    for (let i = 0; i < childNodes.length; i++) {
      const item = childNodes[i];

      if (item.isExplicitBreak) {
        const remaining = Math.max(0, bodyHeightPx - yInPage - item.height);
        // Place spacer AFTER the pageBreak node if there is a next node
        const nextItem = childNodes[i + 1];
        if (nextItem) {
          newBreaks.push({
            pos: nextItem.pos,
            spacerHeight: Math.round(remaining + nonBodyGapPx),
            endedPage: currentPage,
          });
          currentPage += 1;
          yInPage = 0;
        }
        continue;
      }

      if (yInPage > 0 && yInPage + item.height > bodyHeightPx) {
        const remaining = Math.max(0, bodyHeightPx - yInPage);
        newBreaks.push({
          pos: item.pos,
          spacerHeight: Math.round(remaining + nonBodyGapPx),
          endedPage: currentPage,
        });
        currentPage += 1;
        yInPage = item.height;
      } else {
        yInPage += item.height;
      }
    }

    const totalPages = Math.max(1, currentPage);
    const prev = paginationPluginKey.getState(view.state);

    const same =
      prev &&
      prev.totalPages === totalPages &&
      prev.breaks.length === newBreaks.length &&
      prev.breaks.every(
        (b, idx) =>
          b.pos === newBreaks[idx].pos &&
          Math.abs(b.spacerHeight - newBreaks[idx].spacerHeight) <= 3 &&
          b.endedPage === newBreaks[idx].endedPage,
      );

    if (!same) {
      const tr = view.state.tr
        .setMeta(paginationPluginKey, { breaks: newBreaks, totalPages })
        .setMeta('addToHistory', false);
      view.dispatch(tr);
    }
  };

  return new Plugin<PaginationPluginState>({
    key: paginationPluginKey,

    state: {
      init: () => ({ breaks: [], totalPages: 1 }),
      apply(tr, value) {
        const meta = tr.getMeta(paginationPluginKey) as PaginationPluginState | undefined;
        if (meta) return meta;
        if (tr.docChanged) {
          return {
            breaks: value.breaks.map((b) => ({
              ...b,
              pos: tr.mapping.map(b.pos),
            })),
            totalPages: value.totalPages,
          };
        }
        return value;
      },
    },

    props: {
      decorations(state) {
        const pluginState = paginationPluginKey.getState(state);
        if (!pluginState || pluginState.breaks.length === 0) {
          return DecorationSet.empty;
        }
        const metrics = getMetrics();
        const decos = pluginState.breaks
          .filter((b) => b.pos >= 0 && b.pos <= state.doc.content.size)
          .map((b) =>
            Decoration.widget(
              b.pos,
              () => buildBreakWidget(b, pluginState.totalPages, metrics),
              {
                side: -1,
                key: `page-break-${b.endedPage}-${b.pos}-${b.spacerHeight}-${metrics.headerFooter.headerText}-${metrics.headerFooter.footerText}-${metrics.headerFooter.enabled}-${metrics.headerFooter.differentFirstPage}-${pluginState.totalPages}`,
              },
            ),
          );
        return DecorationSet.create(state.doc, decos);
      },
    },

    view(editorView) {
      let lastMetricsSignature = '';
      const getSignature = () => {
        const m = getMetrics();
        return `${m.pageWidthPx}:${m.pageHeightPx}:${m.topMarginPx}:${m.bottomMarginPx}:${m.leftMarginPx}:${m.rightMarginPx}:${m.headerFooter.enabled}:${m.headerFooter.differentFirstPage}:${m.headerFooter.headerText}:${m.headerFooter.footerText}:${m.headerFooter.firstPageHeaderText}:${m.headerFooter.firstPageFooterText}:${m.headerFooter.showPageNumbers}`;
      };

      const schedule = () => {
        if (scheduled) return;
        scheduled = true;
        requestAnimationFrame(() => {
          scheduled = false;
          lastMetricsSignature = getSignature();
          measureAndDispatch(editorView);
        });
      };

      schedule();

      return {
        update(view, prevState) {
          const nextSig = getSignature();
          if (view.state.doc !== prevState.doc || nextSig !== lastMetricsSignature) {
            schedule();
          }
        },
      };
    },
  });
}

export function getPageNumberForPos(state: EditorState, pos: number): number {
  const pluginState = paginationPluginKey.getState(state);
  if (!pluginState || pluginState.breaks.length === 0) return 1;
  let page = 1;
  for (const b of pluginState.breaks) {
    if (pos >= b.pos) {
      page = b.endedPage + 1;
    } else {
      break;
    }
  }
  return page;
}

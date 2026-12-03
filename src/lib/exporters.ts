import {
  AlignmentType,
  BorderStyle,
  Document,
  ExternalHyperlink,
  Footer,
  FootnoteReferenceRun,
  Header,
  HeadingLevel,
  ImageRun,
  Packer,
  PageBreak as DocxPageBreak,
  PageNumber,
  PageOrientation,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  UnderlineType,
  VerticalAlign,
  WidthType,
  convertMillimetersToTwip,
} from 'docx';
import { saveAs } from 'file-saver';
import mammoth from 'mammoth';
import {
  PAPER_DIMENSIONS,
  resolvePageMargins,
  type LokalDocument,
} from '../types/document';

export function safeFilename(title: string): string {
  const cleaned = title.trim().replace(/[\\/:*?"<>|]+/g, '_');
  return cleaned || 'Dokumen_LokalDoc';
}

function parseColorToHex(color: string | undefined | null): string | undefined {
  if (!color) return undefined;
  const trimmed = color.trim();
  if (trimmed.startsWith('#')) {
    const hex = trimmed.slice(1);
    if (hex.length === 3) {
      return hex
        .split('')
        .map((c) => c + c)
        .join('')
        .toUpperCase();
    }
    if (hex.length === 6) return hex.toUpperCase();
  }
  const rgbMatch = trimmed.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
  if (rgbMatch) {
    const r = Number(rgbMatch[1]).toString(16).padStart(2, '0');
    const g = Number(rgbMatch[2]).toString(16).padStart(2, '0');
    const b = Number(rgbMatch[3]).toString(16).padStart(2, '0');
    return `${r}${g}${b}`.toUpperCase();
  }
  return undefined;
}

function mapHighlightColor(
  color: string | undefined | null,
):
  | 'yellow'
  | 'green'
  | 'cyan'
  | 'magenta'
  | 'blue'
  | 'red'
  | undefined {
  if (!color) return undefined;
  const c = color.toLowerCase();
  if (c.includes('ffeb3b') || c.includes('fef08a') || c.includes('fde047') || c === 'yellow') return 'yellow';
  if (c.includes('bbf7d0') || c.includes('86efac') || c === 'green') return 'green';
  if (c.includes('bae6fd') || c.includes('a5f3fc') || c === 'cyan') return 'cyan';
  if (c.includes('fbcfe8') || c.includes('f5d0fe') || c === 'magenta') return 'magenta';
  if (c.includes('fecaca') || c === 'red') return 'red';
  if (c.includes('bfdbfe') || c === 'blue') return 'blue';
  return 'yellow';
}

function parseFontSizeHalfPoints(sizeStr: string | undefined | null): number | undefined {
  if (!sizeStr) return undefined;
  const match = sizeStr.match(/([\d.]+)\s*(pt|px)?/i);
  if (!match) return undefined;
  let pt = parseFloat(match[1]);
  if (Number.isNaN(pt) || pt <= 0) return undefined;
  if (match[2]?.toLowerCase() === 'px') {
    pt = pt * 0.75;
  }
  return Math.round(pt * 2);
}

function mapAlignment(align: string | null | undefined): (typeof AlignmentType)[keyof typeof AlignmentType] | undefined {
  switch (align) {
    case 'center':
      return AlignmentType.CENTER;
    case 'right':
      return AlignmentType.RIGHT;
    case 'justify':
      return AlignmentType.JUSTIFIED;
    case 'left':
      return AlignmentType.LEFT;
    default:
      return undefined;
  }
}

interface InlineStyleState {
  bold?: boolean;
  italics?: boolean;
  underline?: boolean;
  strike?: boolean;
  subScript?: boolean;
  superScript?: boolean;
  color?: string;
  highlight?: ReturnType<typeof mapHighlightColor>;
  font?: string;
  size?: number;
  linkHref?: string;
}

interface NoteCollectState {
  footnotes: { id: number; text: string }[];
  endnotes: { index: number; text: string }[];
}

function collectInlineRuns(
  node: Node,
  inherited: InlineStyleState = {},
  notesState?: NoteCollectState,
): (TextRun | ExternalHyperlink | FootnoteReferenceRun)[] {
  const runs: (TextRun | ExternalHyperlink | FootnoteReferenceRun)[] = [];

  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.textContent ?? '';
    if (!text) return runs;

    const run = new TextRun({
      text,
      bold: inherited.bold,
      italics: inherited.italics,
      underline: inherited.underline ? { type: UnderlineType.SINGLE } : undefined,
      strike: inherited.strike,
      subScript: inherited.subScript,
      superScript: inherited.superScript,
      color: inherited.linkHref ? '2563EB' : inherited.color,
      highlight: inherited.highlight,
      font: inherited.font,
      size: inherited.size,
    });

    if (inherited.linkHref) {
      runs.push(
        new ExternalHyperlink({
          link: inherited.linkHref,
          children: [run],
        }),
      );
    } else {
      runs.push(run);
    }
    return runs;
  }

  if (node.nodeType !== Node.ELEMENT_NODE) return runs;
  const el = node as HTMLElement;
  const tag = el.tagName.toLowerCase();

  if (tag === 'br') {
    runs.push(new TextRun({ break: 1 }));
    return runs;
  }

  if (el.getAttribute('data-type') === 'footnote-ref') {
    const noteText = el.getAttribute('data-note') || '';
    const nextId = (notesState?.footnotes.length ?? 0) + 1;
    notesState?.footnotes.push({ id: nextId, text: noteText });
    runs.push(new FootnoteReferenceRun(nextId));
    return runs;
  }

  if (el.getAttribute('data-type') === 'endnote-ref') {
    const noteText = el.getAttribute('data-note') || '';
    const idx = (notesState?.endnotes.length ?? 0) + 1;
    notesState?.endnotes.push({ index: idx, text: noteText });
    runs.push(new TextRun({ text: `(e${idx})`, superScript: true, color: '7C3AED' }));
    return runs;
  }

  if (el.getAttribute('data-type') === 'math-inline') {
    const latex = el.getAttribute('data-latex') || '';
    runs.push(new TextRun({ text: latex, font: 'Cambria Math', italics: true }));
    return runs;
  }

  const next: InlineStyleState = { ...inherited };

  if (tag === 'strong' || tag === 'b') next.bold = true;
  if (tag === 'em' || tag === 'i') next.italics = true;
  if (tag === 'u') next.underline = true;
  if (tag === 's' || tag === 'del' || tag === 'strike') next.strike = true;
  if (tag === 'sub') next.subScript = true;
  if (tag === 'sup') next.superScript = true;
  if (tag === 'code') next.font = 'JetBrains Mono';
  if (tag === 'mark') {
    next.highlight = mapHighlightColor(el.style.backgroundColor || el.getAttribute('data-color') || 'yellow');
  }
  if (tag === 'a') {
    const href = el.getAttribute('href');
    if (href) {
      next.linkHref = href;
      next.underline = true;
    }
  }

  if (el.style.color) {
    const hex = parseColorToHex(el.style.color);
    if (hex) next.color = hex;
  }
  if (el.style.backgroundColor && tag !== 'mark') {
    const hl = mapHighlightColor(el.style.backgroundColor);
    if (hl) next.highlight = hl;
  }
  if (el.style.fontFamily) {
    next.font = el.style.fontFamily.split(',')[0].replace(/['"]/g, '').trim();
  }
  if (el.style.fontSize) {
    const sz = parseFontSizeHalfPoints(el.style.fontSize);
    if (sz) next.size = sz;
  }

  el.childNodes.forEach((child) => {
    runs.push(...collectInlineRuns(child, next, notesState));
  });

  return runs;
}

async function dataUrlToPngBytes(
  src: string,
  targetWidth?: number | null,
): Promise<{ bytes: Uint8Array; type: 'png' | 'jpg' | 'gif' | 'bmp'; width: number; height: number } | null> {
  try {
    const match = src.match(/^data:image\/([a-zA-Z0-9+.-]+);base64,(.+)$/);
    if (!match) return null;

    const mimeSubtype = match[1].toLowerCase();
    const img = new window.Image();
    img.src = src;
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Image load failed'));
    });

    const maxWidth = targetWidth || 540;
    const natW = img.naturalWidth || 400;
    const natH = img.naturalHeight || 300;
    const scale = targetWidth ? targetWidth / natW : natW > maxWidth ? maxWidth / natW : 1;
    const width = Math.round(natW * scale);
    const height = Math.round(natH * scale);

    if (mimeSubtype === 'png' || mimeSubtype === 'jpeg' || mimeSubtype === 'jpg' || mimeSubtype === 'gif' || mimeSubtype === 'bmp') {
      const bin = atob(match[2]);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const docxType = mimeSubtype === 'jpeg' ? 'jpg' : (mimeSubtype as 'png' | 'jpg' | 'gif' | 'bmp');
      return { bytes, type: docxType, width, height };
    }

    const canvas = document.createElement('canvas');
    canvas.width = natW;
    canvas.height = natH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0);
    const pngDataUrl = canvas.toDataURL('image/png');
    const pngB64 = pngDataUrl.split(',')[1];
    const bin = atob(pngB64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return { bytes, type: 'png', width, height };
  } catch {
    return null;
  }
}

async function convertElementsToDocxChildren(
  container: HTMLElement,
  notesState: NoteCollectState,
): Promise<(Paragraph | Table)[]> {
  const blocks: (Paragraph | Table)[] = [];

  for (const node of Array.from(container.childNodes)) {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent?.trim();
      if (text) {
        blocks.push(new Paragraph({ children: [new TextRun(text)] }));
      }
      continue;
    }

    if (node.nodeType !== Node.ELEMENT_NODE) continue;
    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();
    const dataType = el.getAttribute('data-type');

    if (dataType === 'page-break') {
      blocks.push(new Paragraph({ children: [new DocxPageBreak()] }));
      continue;
    }

    if (dataType === 'toc-block') {
      blocks.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          children: [new TextRun({ text: 'Daftar Isi', bold: true })],
        }),
      );
      try {
        const items = JSON.parse(el.getAttribute('data-items') || '[]') as {
          level: number;
          text: string;
          page: number;
        }[];
        items.forEach((item) => {
          blocks.push(
            new Paragraph({
              indent: { left: (item.level - 1) * 320 },
              children: [new TextRun(`${item.text} .......... ${item.page}`)],
            }),
          );
        });
      } catch {
        // ignore
      }
      continue;
    }

    if (dataType === 'math-block') {
      const latex = el.getAttribute('data-latex') || '';
      blocks.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [new TextRun({ text: latex, font: 'Cambria Math', italics: true })],
        }),
      );
      continue;
    }

    if (dataType === 'shape-box') {
      const text = el.getAttribute('data-text') || `[Bentuk: ${el.getAttribute('data-shape') || 'persegi'}]`;
      blocks.push(
        new Paragraph({
          border: {
            top: { color: '1D4ED8', space: 4, style: BorderStyle.SINGLE, size: 6 },
            bottom: { color: '1D4ED8', space: 4, style: BorderStyle.SINGLE, size: 6 },
            left: { color: '1D4ED8', space: 4, style: BorderStyle.SINGLE, size: 6 },
            right: { color: '1D4ED8', space: 4, style: BorderStyle.SINGLE, size: 6 },
          },
          children: [new TextRun(text)],
        }),
      );
      continue;
    }

    if (dataType === 'chart-block') {
      const chartTitle = el.getAttribute('data-title') || 'Grafik';
      blocks.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [new TextRun({ text: `[Grafik: ${chartTitle}]`, bold: true })],
        }),
      );
      continue;
    }

    if (tag === 'hr') {
      blocks.push(
        new Paragraph({
          border: {
            bottom: { color: 'CBD5E1', space: 4, style: BorderStyle.SINGLE, size: 6 },
          },
          spacing: { after: 160 },
        }),
      );
      continue;
    }

    if (tag === 'img') {
      const src = el.getAttribute('src');
      const customWidth = parseInt(el.getAttribute('data-width') || '0', 10) || null;
      const caption = el.getAttribute('data-caption');
      if (src) {
        const imgData = await dataUrlToPngBytes(src, customWidth);
        if (imgData) {
          blocks.push(
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                new ImageRun({
                  data: imgData.bytes,
                  type: imgData.type,
                  transformation: { width: imgData.width, height: imgData.height },
                }),
              ],
            }),
          );
          if (caption) {
            blocks.push(
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [new TextRun({ text: caption, italics: true, size: 19, color: '64748B' })],
              }),
            );
          }
        }
      }
      continue;
    }

    if (tag === 'h1' || tag === 'h2' || tag === 'h3') {
      const headingMap = {
        h1: HeadingLevel.HEADING_1,
        h2: HeadingLevel.HEADING_2,
        h3: HeadingLevel.HEADING_3,
      } as const;
      const indentLevel = parseInt(el.getAttribute('data-indent') || '0', 10) || 0;
      blocks.push(
        new Paragraph({
          heading: headingMap[tag],
          alignment: mapAlignment(el.style.textAlign),
          indent: indentLevel > 0 ? { left: indentLevel * 360 } : undefined,
          children: collectInlineRuns(el, {}, notesState),
        }),
      );
      continue;
    }

    if (tag === 'p' || tag === 'blockquote' || tag === 'pre') {
      const imgChild = el.querySelector('img');
      if (imgChild && el.textContent?.trim() === '') {
        const src = imgChild.getAttribute('src');
        const customWidth = parseInt(imgChild.getAttribute('data-width') || '0', 10) || null;
        if (src) {
          const imgData = await dataUrlToPngBytes(src, customWidth);
          if (imgData) {
            blocks.push(
              new Paragraph({
                alignment: mapAlignment(el.style.textAlign) ?? AlignmentType.CENTER,
                children: [
                  new ImageRun({
                    data: imgData.bytes,
                    type: imgData.type,
                    transformation: { width: imgData.width, height: imgData.height },
                  }),
                ],
              }),
            );
            continue;
          }
        }
      }

      const indentLevel = parseInt(el.getAttribute('data-indent') || '0', 10) || 0;
      const firstLinePx = parseInt(el.getAttribute('data-first-indent') || '0', 10) || 0;
      const hangingPx = parseInt(el.getAttribute('data-hanging-indent') || '0', 10) || 0;
      const lineHeightVal = el.style.lineHeight ? parseFloat(el.style.lineHeight) : undefined;

      blocks.push(
        new Paragraph({
          alignment: mapAlignment(el.style.textAlign),
          indent:
            tag === 'blockquote'
              ? { left: 480 }
              : {
                  left: indentLevel > 0 ? indentLevel * 360 : hangingPx > 0 ? hangingPx * 15 : undefined,
                  firstLine: firstLinePx > 0 ? firstLinePx * 15 : undefined,
                  hanging: hangingPx > 0 ? hangingPx * 15 : undefined,
                },
          spacing:
            lineHeightVal && !Number.isNaN(lineHeightVal)
              ? { line: Math.round(lineHeightVal * 240), after: 120 }
              : { after: 120 },
          children: collectInlineRuns(
            el,
            tag === 'blockquote'
              ? { italics: true, color: '475569' }
              : tag === 'pre'
                ? { font: 'JetBrains Mono', size: 20 }
                : {},
            notesState,
          ),
        }),
      );
      continue;
    }

    if (tag === 'ul' || tag === 'ol') {
      const isTaskList = el.getAttribute('data-type') === 'taskList';
      const items = Array.from(el.children).filter((c) => c.tagName.toLowerCase() === 'li') as HTMLElement[];
      items.forEach((li, index) => {
        const checked = li.getAttribute('data-checked') === 'true';
        const prefix = isTaskList
          ? checked
            ? '☑ '
            : '☐ '
          : tag === 'ol'
            ? `${index + 1}. `
            : '• ';
        const runs = collectInlineRuns(li, {}, notesState);
        blocks.push(
          new Paragraph({
            indent: { left: 420 },
            spacing: { after: 80 },
            children: [new TextRun({ text: prefix, bold: isTaskList }), ...runs],
          }),
        );
      });
      continue;
    }

    if (tag === 'table') {
      const tableTheme = el.getAttribute('data-table-theme') || 'classic';
      const borderStyleAttr = el.getAttribute('data-border-style') || 'solid';
      const docxBorderStyle =
        borderStyleAttr === 'none'
          ? BorderStyle.NONE
          : borderStyleAttr === 'dashed'
            ? BorderStyle.DASHED
            : borderStyleAttr === 'dotted'
              ? BorderStyle.DOTTED
              : BorderStyle.SINGLE;
      const themeHeaderHex =
        tableTheme === 'corporate_blue'
          ? '1E40AF'
          : tableTheme === 'minimal_gray'
            ? '334155'
            : tableTheme === 'emerald_zebra'
              ? '047857'
              : tableTheme === 'dark_slate'
                ? '0F172A'
                : 'F1F5F9';

      const rows = Array.from(el.querySelectorAll('tr'));
      if (rows.length > 0) {
        const tableRows = rows.map((tr) => {
          const cells = Array.from(tr.children).filter(
            (c) => c.tagName.toLowerCase() === 'td' || c.tagName.toLowerCase() === 'th',
          ) as HTMLElement[];
          return new TableRow({
            tableHeader: cells.some((c) => c.tagName.toLowerCase() === 'th'),
            children: cells.map((cell) => {
              const isHeader = cell.tagName.toLowerCase() === 'th';
              const bgHex = parseColorToHex(cell.style.backgroundColor);
              const colspan = parseInt(cell.getAttribute('colspan') || '1', 10) || 1;
              const rowspan = parseInt(cell.getAttribute('rowspan') || '1', 10) || 1;
              const vAlign =
                cell.style.verticalAlign === 'middle'
                  ? VerticalAlign.CENTER
                  : cell.style.verticalAlign === 'bottom'
                    ? VerticalAlign.BOTTOM
                    : VerticalAlign.TOP;
              const headerTextColor =
                isHeader && tableTheme !== 'classic' ? 'FFFFFF' : undefined;

              return new TableCell({
                columnSpan: colspan > 1 ? colspan : undefined,
                rowSpan: rowspan > 1 ? rowspan : undefined,
                verticalAlign: vAlign,
                shading: bgHex
                  ? { fill: bgHex }
                  : isHeader
                    ? { fill: themeHeaderHex }
                    : undefined,
                borders: {
                  top: { style: docxBorderStyle, size: 4, color: '94A3B8' },
                  bottom: { style: docxBorderStyle, size: 4, color: '94A3B8' },
                  left: { style: docxBorderStyle, size: 4, color: '94A3B8' },
                  right: { style: docxBorderStyle, size: 4, color: '94A3B8' },
                },
                children: [
                  new Paragraph({
                    children: collectInlineRuns(
                      cell,
                      isHeader ? { bold: true, color: headerTextColor } : {},
                      notesState,
                    ),
                  }),
                ],
              });
            }),
          });
        });

        blocks.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: tableRows,
          }),
        );
      }
      continue;
    }

    const nested = await convertElementsToDocxChildren(el, notesState);
    blocks.push(...nested);
  }

  return blocks;
}

function buildTokenRuns(template: string): TextRun[] {
  const parts = template.split(/(\{PAGE\}|\{TOTAL\})/gi);
  return parts
    .filter(Boolean)
    .map((part) => {
      if (part.toUpperCase() === '{PAGE}') {
        return new TextRun({ children: [PageNumber.CURRENT], size: 18, color: '64748B' });
      }
      if (part.toUpperCase() === '{TOTAL}') {
        return new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 18, color: '64748B' });
      }
      return new TextRun({ text: part, size: 18, color: '64748B' });
    });
}

export async function buildDocxBlob(doc: LokalDocument): Promise<Blob> {
  const parser = new DOMParser();
  const parsed = parser.parseFromString(doc.content || '<p></p>', 'text/html');
  const notesState: NoteCollectState = { footnotes: [], endnotes: [] };
  const children = await convertElementsToDocxChildren(parsed.body, notesState);

  if (notesState.endnotes.length > 0) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_3,
        spacing: { before: 240 },
        children: [new TextRun('Catatan Akhir')],
      }),
    );
    notesState.endnotes.forEach((en) => {
      children.push(
        new Paragraph({
          children: [new TextRun({ text: `(e${en.index}) ${en.text}`, size: 19, color: '475569' })],
        }),
      );
    });
  }

  if (children.length === 0) {
    children.push(new Paragraph({ children: [] }));
  }

  const footnotesMap: Record<number, { children: Paragraph[] }> = {};
  notesState.footnotes.forEach((fn) => {
    footnotesMap[fn.id] = {
      children: [
        new Paragraph({
          children: [new TextRun({ text: fn.text, size: 18 })],
        }),
      ],
    };
  });

  const dims = PAPER_DIMENSIONS[doc.pageSetup.size];
  const margins = resolvePageMargins(doc.pageSetup);
  const isLandscape = doc.pageSetup.orientation === 'landscape';
  const hf = doc.headerFooter;

  const headers = hf.enabled
    ? {
        default: hf.headerText
          ? new Header({
              children: [
                new Paragraph({
                  alignment: AlignmentType.RIGHT,
                  children: buildTokenRuns(hf.headerText),
                }),
              ],
            })
          : undefined,
        first:
          hf.differentFirstPage && hf.firstPageHeaderText
            ? new Header({
                children: [
                  new Paragraph({
                    alignment: AlignmentType.RIGHT,
                    children: buildTokenRuns(hf.firstPageHeaderText),
                  }),
                ],
              })
            : undefined,
      }
    : undefined;

  const defaultFooterTemplate =
    hf.footerText || (hf.showPageNumbers ? 'Halaman {PAGE} dari {TOTAL}' : '');

  const footers = hf.enabled
    ? {
        default: defaultFooterTemplate
          ? new Footer({
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: buildTokenRuns(defaultFooterTemplate),
                }),
              ],
            })
          : undefined,
        first:
          hf.differentFirstPage && hf.firstPageFooterText
            ? new Footer({
                children: [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: buildTokenRuns(hf.firstPageFooterText),
                  }),
                ],
              })
            : undefined,
      }
    : undefined;

  const docxDocument = new Document({
    title: doc.title,
    footnotes: Object.keys(footnotesMap).length > 0 ? footnotesMap : undefined,
    sections: [
      {
        properties: {
          titlePage: hf.differentFirstPage,
          page: {
            size: {
              width: convertMillimetersToTwip(dims.widthMm),
              height: convertMillimetersToTwip(dims.heightMm),
              orientation: isLandscape ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT,
            },
            margin: {
              top: convertMillimetersToTwip(margins.topMm),
              right: convertMillimetersToTwip(margins.rightMm),
              bottom: convertMillimetersToTwip(margins.bottomMm),
              left: convertMillimetersToTwip(margins.leftMm),
            },
          },
        },
        headers,
        footers,
        children,
      },
    ],
  });

  return await Packer.toBlob(docxDocument);
}

export async function exportToDocx(doc: LokalDocument): Promise<void> {
  const blob = await buildDocxBlob(doc);
  saveAs(blob, `${safeFilename(doc.title)}.docx`);
}

export function exportToPdf(doc: LokalDocument): void {
  const dims = PAPER_DIMENSIONS[doc.pageSetup.size];
  const margins = resolvePageMargins(doc.pageSetup);
  const isLandscape = doc.pageSetup.orientation === 'landscape';
  const widthMm = isLandscape ? dims.heightMm : dims.widthMm;
  const heightMm = isLandscape ? dims.widthMm : dims.heightMm;

  const styleId = 'lokaldoc-dynamic-print-page';
  let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = styleId;
    document.head.appendChild(styleEl);
  }
  const hf = doc.headerFooter;
  const footerText = hf.enabled
    ? (hf.footerText || '').replace(/\{PAGE\}/gi, '" counter(page) "').replace(/\{TOTAL\}/gi, '" counter(pages) "')
    : '';
  const headerText = hf.enabled ? (hf.headerText || '').replace(/"/g, '\\"') : '';

  styleEl.textContent = `
    @page {
      size: ${widthMm}mm ${heightMm}mm;
      margin: ${margins.topMm}mm ${margins.rightMm}mm ${margins.bottomMm}mm ${margins.leftMm}mm;
      ${
        hf.enabled && headerText
          ? `@top-right { content: "${headerText}"; font-size: 9pt; color: #64748b; }`
          : ''
      }
      ${
        hf.enabled && footerText
          ? `@bottom-center { content: "${footerText}"; font-size: 9pt; color: #64748b; }`
          : ''
      }
    }
  `;

  const prevTitle = document.title;
  document.title = safeFilename(doc.title);
  window.print();
  setTimeout(() => {
    document.title = prevTitle;
  }, 500);
}

export function exportToHtml(doc: LokalDocument): void {
  const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(doc.title)}</title>
  <style>
    body {
      font-family: "Inter", Calibri, "Segoe UI", Arial, sans-serif;
      font-size: 11pt;
      line-height: 1.5;
      color: #111827;
      max-width: 794px;
      margin: 40px auto;
      padding: 0 24px;
    }
    h1 { font-size: 20pt; color: #1e3a8a; }
    h2 { font-size: 15pt; color: #1d4ed8; }
    h3 { font-size: 12.5pt; color: #334155; }
    table { border-collapse: collapse; width: 100%; margin: 12px 0; }
    td, th { border: 1px solid #94a3b8; padding: 6px 10px; text-align: left; }
    th { background: #f1f5f9; }
    blockquote { border-left: 3px solid #cbd5e1; padding-left: 1em; color: #475569; font-style: italic; }
    img { max-width: 100%; height: auto; }
    .lokaldoc-page-break { page-break-after: always; border-top: 1px dashed #cbd5e1; margin: 24px 0; }
  </style>
</head>
<body>
${doc.content}
</body>
</html>`;
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  saveAs(blob, `${safeFilename(doc.title)}.html`);
}

export function exportToTxt(doc: LokalDocument): void {
  const parser = new DOMParser();
  const parsed = parser.parseFromString(doc.content || '', 'text/html');
  const lines: string[] = [];

  parsed.body.childNodes.forEach((node) => {
    const text = (node.textContent || '').trim();
    if (text) lines.push(text);
  });

  const blob = new Blob([lines.join('\n\n')], { type: 'text/plain;charset=utf-8' });
  saveAs(blob, `${safeFilename(doc.title)}.txt`);
}

function inlineNodeToMarkdown(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return node.textContent || '';
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return '';
  const el = node as HTMLElement;
  const tag = el.tagName.toLowerCase();
  if (tag === 'br') return '\n';
  if (el.getAttribute('data-type') === 'math-inline') {
    return `$${el.getAttribute('data-latex') || ''}$`;
  }

  const inner = Array.from(el.childNodes).map(inlineNodeToMarkdown).join('');
  if (tag === 'strong' || tag === 'b') return `**${inner}**`;
  if (tag === 'em' || tag === 'i') return `*${inner}*`;
  if (tag === 's' || tag === 'del' || tag === 'strike') return `~~${inner}~~`;
  if (tag === 'code') return `\`${inner}\``;
  if (tag === 'a') {
    const href = el.getAttribute('href') || '';
    return `[${inner}](${href})`;
  }
  return inner;
}

export function exportToMarkdown(doc: LokalDocument): void {
  const parser = new DOMParser();
  const parsed = parser.parseFromString(doc.content || '', 'text/html');
  const out: string[] = [];

  Array.from(parsed.body.children).forEach((el) => {
    const tag = el.tagName.toLowerCase();
    const dataType = el.getAttribute('data-type');
    if (dataType === 'page-break') {
      out.push('---');
      return;
    }
    if (dataType === 'math-block') {
      out.push(`$$\n${el.getAttribute('data-latex') || ''}\n$$`);
      return;
    }
    if (tag === 'h1') out.push(`# ${inlineNodeToMarkdown(el).trim()}`);
    else if (tag === 'h2') out.push(`## ${inlineNodeToMarkdown(el).trim()}`);
    else if (tag === 'h3') out.push(`### ${inlineNodeToMarkdown(el).trim()}`);
    else if (tag === 'hr') out.push('---');
    else if (tag === 'blockquote') {
      out.push(`> ${inlineNodeToMarkdown(el).trim()}`);
    } else if (tag === 'ul') {
      const isTask = el.getAttribute('data-type') === 'taskList';
      Array.from(el.children).forEach((li) => {
        const checked = li.getAttribute('data-checked') === 'true';
        const prefix = isTask ? (checked ? '- [x] ' : '- [ ] ') : '- ';
        out.push(`${prefix}${inlineNodeToMarkdown(li).trim()}`);
      });
    } else if (tag === 'ol') {
      Array.from(el.children).forEach((li, i) => {
        out.push(`${i + 1}. ${inlineNodeToMarkdown(li).trim()}`);
      });
    } else if (tag === 'table') {
      const rows = Array.from(el.querySelectorAll('tr'));
      rows.forEach((tr, rowIdx) => {
        const cells = Array.from(tr.children).map((c) => inlineNodeToMarkdown(c).trim().replace(/\|/g, '\\|'));
        out.push(`| ${cells.join(' | ')} |`);
        if (rowIdx === 0) {
          out.push(`| ${cells.map(() => '---').join(' | ')} |`);
        }
      });
    } else {
      const txt = inlineNodeToMarkdown(el).trim();
      if (txt) out.push(txt);
    }
  });

  const blob = new Blob([out.join('\n\n')], { type: 'text/markdown;charset=utf-8' });
  saveAs(blob, `${safeFilename(doc.title)}.md`);
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function simpleMarkdownToHtml(md: string): string {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const html: string[] = [];
  let inUl = false;
  let inOl = false;

  const closeLists = () => {
    if (inUl) {
      html.push('</ul>');
      inUl = false;
    }
    if (inOl) {
      html.push('</ol>');
      inOl = false;
    }
  };

  const formatInline = (text: string) =>
    escapeHtml(text)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/~~(.+?)~~/g, '<s>$1</s>')
      .replace(/`(.+?)`/g, '<code>$1</code>')
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      closeLists();
      continue;
    }
    if (line === '---' || line === '***') {
      closeLists();
      html.push('<hr>');
    } else if (line.startsWith('### ')) {
      closeLists();
      html.push(`<h3>${formatInline(line.slice(4))}</h3>`);
    } else if (line.startsWith('## ')) {
      closeLists();
      html.push(`<h2>${formatInline(line.slice(3))}</h2>`);
    } else if (line.startsWith('# ')) {
      closeLists();
      html.push(`<h1>${formatInline(line.slice(2))}</h1>`);
    } else if (line.startsWith('> ')) {
      closeLists();
      html.push(`<blockquote><p>${formatInline(line.slice(2))}</p></blockquote>`);
    } else if (/^[-*] /.test(line)) {
      if (inOl) {
        html.push('</ol>');
        inOl = false;
      }
      if (!inUl) {
        html.push('<ul>');
        inUl = true;
      }
      html.push(`<li>${formatInline(line.slice(2))}</li>`);
    } else if (/^\d+\. /.test(line)) {
      if (inUl) {
        html.push('</ul>');
        inUl = false;
      }
      if (!inOl) {
        html.push('<ol>');
        inOl = true;
      }
      html.push(`<li>${formatInline(line.replace(/^\d+\.\s+/, ''))}</li>`);
    } else {
      closeLists();
      html.push(`<p>${formatInline(line)}</p>`);
    }
  }

  closeLists();
  return html.join('\n') || '<p></p>';
}

function sanitizeImportedHtml(rawHtml: string): string {
  const parser = new DOMParser();
  const parsed = parser.parseFromString(rawHtml, 'text/html');
  parsed.querySelectorAll('script, style, iframe, object, embed').forEach((el) => el.remove());
  parsed.querySelectorAll('*').forEach((el) => {
    for (const attr of Array.from(el.attributes)) {
      if (attr.name.toLowerCase().startsWith('on')) {
        el.removeAttribute(attr.name);
      }
    }
  });
  return parsed.body.innerHTML || '<p></p>';
}

export async function importDocxArrayBuffer(
  arrayBuffer: ArrayBuffer,
  baseTitle: string,
): Promise<{ title: string; content: string }> {
  try {
    const nodeBuffer = (
      globalThis as unknown as { Buffer?: { from: (ab: ArrayBuffer) => Uint8Array } }
    ).Buffer;
    const mammothInput = nodeBuffer
      ? ({ buffer: nodeBuffer.from(arrayBuffer) } as unknown as { arrayBuffer: ArrayBuffer })
      : { arrayBuffer };

    const result = await mammoth.convertToHtml(mammothInput, {
      styleMap: [
        "p[style-name='Title'] => h1:fresh",
        "p[style-name='Subtitle'] => h2:fresh",
        "p[style-name='Quote'] => blockquote > p:fresh",
        "p[style-name='Intense Quote'] => blockquote > p:fresh",
        'u => u',
        'strike => s',
      ],
    });
    const content = sanitizeImportedHtml(result.value);
    return { title: baseTitle, content };
  } catch {
    throw new Error(
      'Berkas .docx rusak atau formatnya tidak valid. Pastikan berkas berasal dari Microsoft Word (.docx).',
    );
  }
}

export async function importDocumentFile(
  file: File,
): Promise<{ title: string; content: string }> {
  const name = file.name || 'Dokumen Impor';
  const ext = name.split('.').pop()?.toLowerCase() || '';
  const baseTitle = name.replace(/\.[^.]+$/, '') || 'Dokumen Impor';

  if (file.size === 0) {
    throw new Error('Berkas kosong dan tidak dapat diimpor.');
  }

  if (ext === 'docx') {
    const arrayBuffer = await file.arrayBuffer();
    return await importDocxArrayBuffer(arrayBuffer, baseTitle);
  }

  if (ext === 'txt') {
    const text = await file.text();
    const paragraphs = text
      .replace(/\r\n/g, '\n')
      .split(/\n{2,}/)
      .map((p) => `<p>${escapeHtml(p).replace(/\n/g, '<br>')}</p>`)
      .join('');
    return { title: baseTitle, content: paragraphs || '<p></p>' };
  }

  if (ext === 'html' || ext === 'htm') {
    const raw = await file.text();
    return { title: baseTitle, content: sanitizeImportedHtml(raw) };
  }

  if (ext === 'md' || ext === 'markdown') {
    const md = await file.text();
    return { title: baseTitle, content: simpleMarkdownToHtml(md) };
  }

  throw new Error(
    `Format ".${ext}" tidak didukung. Gunakan berkas .docx, .txt, .html, atau .md.`,
  );
}

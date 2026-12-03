import {
  AlignmentType,
  BorderStyle,
  Document,
  ExternalHyperlink,
  Footer,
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
  WidthType,
  convertMillimetersToTwip,
} from 'docx';
import { saveAs } from 'file-saver';
import mammoth from 'mammoth';
import {
  MARGIN_PRESETS,
  PAPER_DIMENSIONS,
  type LokalDocument,
} from '../types/document';

function safeFilename(title: string): string {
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
  | 'darkBlue'
  | 'darkCyan'
  | 'darkGreen'
  | 'darkMagenta'
  | 'darkRed'
  | 'darkYellow'
  | 'darkGray'
  | 'lightGray'
  | 'black'
  | 'white'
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

function collectInlineRuns(
  node: Node,
  inherited: InlineStyleState = {},
): (TextRun | ExternalHyperlink)[] {
  const runs: (TextRun | ExternalHyperlink)[] = [];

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

  const next: InlineStyleState = { ...inherited };

  if (tag === 'strong' || tag === 'b') next.bold = true;
  if (tag === 'em' || tag === 'i') next.italics = true;
  if (tag === 'u') next.underline = true;
  if (tag === 's' || tag === 'del' || tag === 'strike') next.strike = true;
  if (tag === 'sub') next.subScript = true;
  if (tag === 'sup') next.superScript = true;
  if (tag === 'code') next.font = 'Courier New';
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
    runs.push(...collectInlineRuns(child, next));
  });

  return runs;
}

async function dataUrlToPngBytes(
  src: string,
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

    const maxWidth = 540;
    const natW = img.naturalWidth || 400;
    const natH = img.naturalHeight || 300;
    const scale = natW > maxWidth ? maxWidth / natW : 1;
    const width = Math.round(natW * scale);
    const height = Math.round(natH * scale);

    if (mimeSubtype === 'png' || mimeSubtype === 'jpeg' || mimeSubtype === 'jpg' || mimeSubtype === 'gif' || mimeSubtype === 'bmp') {
      const bin = atob(match[2]);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const docxType = mimeSubtype === 'jpeg' ? 'jpg' : (mimeSubtype as 'png' | 'jpg' | 'gif' | 'bmp');
      return { bytes, type: docxType, width, height };
    }

    // Fallback: rasterize webp/svg to PNG via canvas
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

    if (el.getAttribute('data-type') === 'page-break') {
      blocks.push(new Paragraph({ children: [new DocxPageBreak()] }));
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
      if (src) {
        const imgData = await dataUrlToPngBytes(src);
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
          children: collectInlineRuns(el),
        }),
      );
      continue;
    }

    if (tag === 'p' || tag === 'blockquote') {
      const imgChild = el.querySelector('img');
      if (imgChild && el.textContent?.trim() === '') {
        const src = imgChild.getAttribute('src');
        if (src) {
          const imgData = await dataUrlToPngBytes(src);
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
      const lineHeightVal = el.style.lineHeight ? parseFloat(el.style.lineHeight) : undefined;
      blocks.push(
        new Paragraph({
          alignment: mapAlignment(el.style.textAlign),
          indent:
            tag === 'blockquote'
              ? { left: 480 }
              : indentLevel > 0
                ? { left: indentLevel * 360 }
                : undefined,
          spacing: lineHeightVal && !Number.isNaN(lineHeightVal)
            ? { line: Math.round(lineHeightVal * 240), after: 120 }
            : { after: 120 },
          children: collectInlineRuns(el, tag === 'blockquote' ? { italics: true, color: '475569' } : {}),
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
        const runs = collectInlineRuns(li);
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
      const rows = Array.from(el.querySelectorAll('tr'));
      if (rows.length > 0) {
        const tableRows = rows.map((tr) => {
          const cells = Array.from(tr.children).filter(
            (c) => c.tagName.toLowerCase() === 'td' || c.tagName.toLowerCase() === 'th',
          ) as HTMLElement[];
          return new TableRow({
            children: cells.map((cell) => {
              const isHeader = cell.tagName.toLowerCase() === 'th';
              return new TableCell({
                shading: isHeader ? { fill: 'F1F5F9' } : undefined,
                children: [
                  new Paragraph({
                    children: collectInlineRuns(cell, isHeader ? { bold: true } : {}),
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

    // Generic container fallback (e.g., div)
    const nested = await convertElementsToDocxChildren(el);
    blocks.push(...nested);
  }

  return blocks;
}

export async function exportToDocx(doc: LokalDocument): Promise<void> {
  const parser = new DOMParser();
  const parsed = parser.parseFromString(doc.content || '<p></p>', 'text/html');
  const children = await convertElementsToDocxChildren(parsed.body);

  if (children.length === 0) {
    children.push(new Paragraph({ children: [] }));
  }

  const dims = PAPER_DIMENSIONS[doc.pageSetup.size];
  const margins = MARGIN_PRESETS[doc.pageSetup.margins];
  const isLandscape = doc.pageSetup.orientation === 'landscape';

  const headerObj =
    doc.headerFooter.enabled && doc.headerFooter.headerText
      ? {
          default: new Header({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({
                    text: doc.headerFooter.headerText,
                    size: 18,
                    color: '64748B',
                  }),
                ],
              }),
            ],
          }),
        }
      : undefined;

  const footerChildren: TextRun[] = [];
  if (doc.headerFooter.enabled) {
    if (doc.headerFooter.footerText) {
      footerChildren.push(
        new TextRun({
          text: doc.headerFooter.footerText + (doc.headerFooter.showPageNumbers ? '   ·   ' : ''),
          size: 18,
          color: '64748B',
        }),
      );
    }
    if (doc.headerFooter.showPageNumbers) {
      footerChildren.push(
        new TextRun({ text: 'Halaman ', size: 18, color: '64748B' }),
        new TextRun({ children: [PageNumber.CURRENT], size: 18, color: '64748B' }),
        new TextRun({ text: ' dari ', size: 18, color: '64748B' }),
        new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 18, color: '64748B' }),
      );
    }
  }

  const footerObj =
    footerChildren.length > 0
      ? {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: footerChildren,
              }),
            ],
          }),
        }
      : undefined;

  const docxDocument = new Document({
    title: doc.title,
    sections: [
      {
        properties: {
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
        headers: headerObj,
        footers: footerObj,
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(docxDocument);
  saveAs(blob, `${safeFilename(doc.title)}.docx`);
}

export function exportToPdf(doc: LokalDocument): void {
  const dims = PAPER_DIMENSIONS[doc.pageSetup.size];
  const margins = MARGIN_PRESETS[doc.pageSetup.margins];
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
  styleEl.textContent = `
    @page {
      size: ${widthMm}mm ${heightMm}mm;
      margin: ${margins.topMm}mm ${margins.rightMm}mm ${margins.bottomMm}mm ${margins.leftMm}mm;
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
      font-family: Calibri, "Segoe UI", Arial, sans-serif;
      font-size: 11pt;
      line-height: 1.5;
      color: #111827;
      max-width: 794px;
      margin: 40px auto;
      padding: 0 24px;
    }
    h1 { font-size: 22pt; color: #1e3a8a; }
    h2 { font-size: 16pt; color: #1d4ed8; }
    h3 { font-size: 13pt; color: #334155; }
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
    if (el.getAttribute('data-type') === 'page-break') {
      out.push('---');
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
    try {
      const arrayBuffer = await file.arrayBuffer();
      const result = await mammoth.convertToHtml({ arrayBuffer });
      const content = sanitizeImportedHtml(result.value);
      return { title: baseTitle, content };
    } catch {
      throw new Error(
        'Berkas .docx rusak atau formatnya tidak valid. Pastikan berkas berasal dari Microsoft Word (.docx).',
      );
    }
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

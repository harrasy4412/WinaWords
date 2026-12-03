import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import * as XLSX from 'xlsx';
import { buildDocxBlob } from './exporters';
import type { LokalDocument } from '../types/document';

export interface MailMergeData {
  columns: string[];
  rows: Record<string, string>[];
  fileName: string;
}

export async function parseMailMergeFile(file: File): Promise<MailMergeData> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error('Berkas tidak memiliki lembar data yang dapat dibaca.');
  }
  const sheet = workbook.Sheets[firstSheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });
  if (rawRows.length === 0) {
    throw new Error('Data sumber kosong atau tidak memiliki baris data.');
  }

  const columnSet = new Set<string>();
  rawRows.forEach((r) => {
    Object.keys(r).forEach((k) => {
      const clean = k.trim();
      if (clean) columnSet.add(clean);
    });
  });

  const columns = Array.from(columnSet);
  const rows: Record<string, string>[] = rawRows.map((r) => {
    const out: Record<string, string> = {};
    columns.forEach((col) => {
      const v = r[col];
      out[col] = v === undefined || v === null ? '' : String(v);
    });
    return out;
  });

  return { columns, rows, fileName: file.name };
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function applyMailMergeTemplate(
  htmlTemplate: string,
  row: Record<string, string>,
): string {
  return htmlTemplate.replace(/\{\{\s*([^{}]+?)\s*\}\}/g, (full, key: string) => {
    const trimmed = key.trim();
    if (trimmed in row) {
      return escapeHtml(row[trimmed]);
    }
    const caseMatch = Object.keys(row).find(
      (k) => k.toLowerCase() === trimmed.toLowerCase(),
    );
    return caseMatch ? escapeHtml(row[caseMatch]) : full;
  });
}

export async function exportMailMergeZip(
  baseDoc: LokalDocument,
  data: MailMergeData,
  nameColumn?: string,
): Promise<number> {
  const zip = new JSZip();
  const baseSafe = baseDoc.title.trim().replace(/[\\/:*?"<>|]/g, '_') || 'Dokumen';

  for (let i = 0; i < data.rows.length; i++) {
    const row = data.rows[i];
    const mergedHtml = applyMailMergeTemplate(baseDoc.content, row);
    const suffixRaw =
      nameColumn && row[nameColumn] ? row[nameColumn] : String(i + 1).padStart(3, '0');
    const suffixSafe = suffixRaw.trim().replace(/[\\/:*?"<>|]/g, '_') || `${i + 1}`;
    const mergedDoc: LokalDocument = {
      ...baseDoc,
      title: `${baseSafe}_${suffixSafe}`,
      content: mergedHtml,
    };
    const blob = await buildDocxBlob(mergedDoc);
    zip.file(`${baseSafe}_${suffixSafe}.docx`, blob);
  }

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  saveAs(zipBlob, `${baseSafe}_mail_merge.zip`);
  return data.rows.length;
}

export function printCombinedMailMergePdf(
  baseDoc: LokalDocument,
  data: MailMergeData,
): void {
  const combinedSections = data.rows
    .map((row) => applyMailMergeTemplate(baseDoc.content, row))
    .join('<div class="mailmerge-page-break"></div>');

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(iframe);

  const docWin = iframe.contentWindow;
  const docRef = iframe.contentDocument;
  if (!docWin || !docRef) {
    iframe.remove();
    return;
  }

  docRef.open();
  docRef.write(`<!doctype html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(baseDoc.title)} - Mail Merge</title>
  <style>
    @page { size: ${baseDoc.pageSetup.size} ${baseDoc.pageSetup.orientation}; margin: 25.4mm; }
    body { font-family: "Inter", Calibri, Arial, sans-serif; color: #111827; font-size: 11pt; line-height: 1.5; }
    table { border-collapse: collapse; width: 100%; margin: 12px 0; }
    td, th { border: 1px solid #94a3b8; padding: 6px 10px; }
    th { background: #f1f5f9; }
    .mailmerge-page-break { page-break-after: always; break-after: page; height: 0; }
  </style>
</head>
<body>${combinedSections}</body>
</html>`);
  docRef.close();

  setTimeout(() => {
    docWin.focus();
    docWin.print();
    setTimeout(() => iframe.remove(), 1200);
  }, 250);
}

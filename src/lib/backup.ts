import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import type { DocumentTemplate, LokalDocument } from '../types/document';

export interface LokalDocBackupPayload {
  version: number;
  exportedAt: number;
  documents: LokalDocument[];
  customTemplates: DocumentTemplate[];
}

export async function exportBackupZip(
  documents: LokalDocument[],
  customTemplates: DocumentTemplate[],
): Promise<void> {
  const zip = new JSZip();
  const payload: LokalDocBackupPayload = {
    version: 1,
    exportedAt: Date.now(),
    documents,
    customTemplates,
  };

  zip.file('lokaldoc-backup.json', JSON.stringify(payload, null, 2));

  const docsFolder = zip.folder('dokumen-html');
  documents.forEach((doc, idx) => {
    const safeName = (doc.title || `dokumen-${idx + 1}`).replace(/[\\/:*?"<>|]+/g, '_');
    docsFolder?.file(`${safeName}.html`, doc.content || '<p></p>');
  });

  const blob = await zip.generateAsync({ type: 'blob' });
  const dateStr = new Date().toISOString().slice(0, 10);
  saveAs(blob, `LokalDoc_Cadangan_${dateStr}.zip`);
}

export async function importBackupZip(
  file: File,
): Promise<{ documents: LokalDocument[]; customTemplates: DocumentTemplate[] }> {
  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(file);
  } catch {
    throw new Error('Berkas .zip rusak atau bukan arsip ZIP yang valid.');
  }

  const manifestFile = zip.file('lokaldoc-backup.json');
  if (!manifestFile) {
    throw new Error('Berkas cadangan tidak memiliki lokaldoc-backup.json.');
  }

  try {
    const jsonText = await manifestFile.async('string');
    const parsed = JSON.parse(jsonText) as Partial<LokalDocBackupPayload>;
    const documents = Array.isArray(parsed.documents) ? parsed.documents : [];
    const customTemplates = Array.isArray(parsed.customTemplates) ? parsed.customTemplates : [];
    return { documents, customTemplates };
  } catch {
    throw new Error('Data cadangan di dalam file ZIP tidak valid atau rusak.');
  }
}

import { saveAs } from 'file-saver';
import { buildDocxBlob, importDocxArrayBuffer } from './exporters';
import type { LokalDocument } from '../types/document';

export interface DesktopBridge {
  isElectron: boolean;
  openDocxFile: () => Promise<{ name: string; data: number[] } | null>;
  saveDocxFile: (defaultName: string, data: number[]) => Promise<{ saved: boolean; path?: string }>;
}

declare global {
  interface Window {
    lokaldocDesktop?: DesktopBridge;
    showOpenFilePicker?: (opts?: {
      multiple?: boolean;
      types?: { description?: string; accept: Record<string, string[]> }[];
    }) => Promise<FileSystemFileHandle[]>;
    showSaveFilePicker?: (opts?: {
      suggestedName?: string;
      types?: { description?: string; accept: Record<string, string[]> }[];
    }) => Promise<FileSystemFileHandle>;
  }
}

export async function openDocxFromDisk(): Promise<{ title: string; content: string } | null> {
  // 1. Electron Desktop Bridge
  if (window.lokaldocDesktop?.isElectron) {
    const res = await window.lokaldocDesktop.openDocxFile();
    if (!res) return null;
    const buffer = new Uint8Array(res.data).buffer;
    const baseTitle = res.name.replace(/\.docx$/i, '') || 'Dokumen Impor';
    return await importDocxArrayBuffer(buffer, baseTitle);
  }

  // 2. Browser File System Access API (Chrome / Edge Desktop)
  if (typeof window.showOpenFilePicker === 'function') {
    try {
      const handles = await window.showOpenFilePicker({
        multiple: false,
        types: [
          {
            description: 'Dokumen Microsoft Word (.docx)',
            accept: {
              'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
            },
          },
        ],
      });
      const handle = handles[0];
      if (!handle) return null;
      const file = await handle.getFile();
      const buffer = await file.arrayBuffer();
      const baseTitle = file.name.replace(/\.docx$/i, '') || 'Dokumen Impor';
      return await importDocxArrayBuffer(buffer, baseTitle);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return null;
      }
      // Fall through to <input type="file">
    }
  }

  // 3. Universal File Input fallback
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.docx';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) {
        resolve(null);
        return;
      }
      try {
        const buffer = await file.arrayBuffer();
        const baseTitle = file.name.replace(/\.docx$/i, '') || 'Dokumen Impor';
        const imported = await importDocxArrayBuffer(buffer, baseTitle);
        resolve(imported);
      } catch (err) {
        reject(err);
      }
    };
    input.click();
  });
}

export async function saveDocxToDisk(doc: LokalDocument): Promise<{ saved: boolean; filename: string }> {
  const safeName = `${doc.title.trim().replace(/[\\/:*?"<>|]/g, '_') || 'Dokumen'}.docx`;
  const blob = await buildDocxBlob(doc);

  // 1. Electron Desktop Bridge
  if (window.lokaldocDesktop?.isElectron) {
    const arrayBuffer = await blob.arrayBuffer();
    const bytes = Array.from(new Uint8Array(arrayBuffer));
    const res = await window.lokaldocDesktop.saveDocxFile(safeName, bytes);
    return { saved: res.saved, filename: safeName };
  }

  // 2. Browser File System Access API
  if (typeof window.showSaveFilePicker === 'function') {
    try {
      const handle = await window.showSaveFilePicker({
        suggestedName: safeName,
        types: [
          {
            description: 'Dokumen Microsoft Word (.docx)',
            accept: {
              'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
            },
          },
        ],
      });
      const writable = await handle.createWritable();
      await writable.write(blob);
      await writable.close();
      return { saved: true, filename: handle.name || safeName };
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return { saved: false, filename: safeName };
      }
      // Fall through to saveAs
    }
  }

  // 3. Universal Download fallback
  saveAs(blob, safeName);
  return { saved: true, filename: safeName };
}

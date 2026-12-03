import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { DocumentTemplate, LokalDocument } from '../types/document';

interface LokalDocDB extends DBSchema {
  documents: {
    key: string;
    value: LokalDocument;
    indexes: { 'by-updated': number };
  };
  custom_templates: {
    key: string;
    value: DocumentTemplate;
    indexes: { 'by-created': number };
  };
}

const DB_NAME = 'lokaldoc_db';
const DB_VERSION = 2;
const DOCS_STORE = 'documents';
const TEMPLATES_STORE = 'custom_templates';

let dbPromise: Promise<IDBPDatabase<LokalDocDB>> | null = null;

function getDB(): Promise<IDBPDatabase<LokalDocDB>> {
  if (!dbPromise) {
    dbPromise = openDB<LokalDocDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(DOCS_STORE)) {
          const store = db.createObjectStore(DOCS_STORE, { keyPath: 'id' });
          store.createIndex('by-updated', 'updatedAt');
        }
        if (!db.objectStoreNames.contains(TEMPLATES_STORE)) {
          const tplStore = db.createObjectStore(TEMPLATES_STORE, { keyPath: 'id' });
          tplStore.createIndex('by-created', 'createdAt');
        }
      },
    });
  }
  return dbPromise;
}

export class StorageError extends Error {
  constructor(message: string, public cause?: unknown) {
    super(message);
    this.name = 'StorageError';
  }
}

function mapStorageError(err: unknown): StorageError {
  if (err instanceof DOMException && err.name === 'QuotaExceededError') {
    return new StorageError(
      'Penyimpanan lokal browser penuh. Hapus beberapa dokumen lama atau ekspor cadangan ZIP.',
      err,
    );
  }
  return new StorageError(
    'Gagal mengakses penyimpanan lokal IndexedDB. Pastikan mode privat tidak membatasi penyimpanan.',
    err,
  );
}

export async function getAllDocuments(): Promise<LokalDocument[]> {
  try {
    const db = await getDB();
    const docs = await db.getAllFromIndex(DOCS_STORE, 'by-updated');
    return docs.sort((a, b) => b.updatedAt - a.updatedAt);
  } catch (err) {
    throw mapStorageError(err);
  }
}

export async function getDocumentById(id: string): Promise<LokalDocument | undefined> {
  try {
    const db = await getDB();
    return await db.get(DOCS_STORE, id);
  } catch (err) {
    throw mapStorageError(err);
  }
}

export async function saveDocument(doc: LokalDocument): Promise<void> {
  try {
    const db = await getDB();
    await db.put(DOCS_STORE, doc);
  } catch (err) {
    throw mapStorageError(err);
  }
}

export async function deleteDocumentById(id: string): Promise<void> {
  try {
    const db = await getDB();
    await db.delete(DOCS_STORE, id);
  } catch (err) {
    throw mapStorageError(err);
  }
}

export async function getAllCustomTemplates(): Promise<DocumentTemplate[]> {
  try {
    const db = await getDB();
    const tpls = await db.getAllFromIndex(TEMPLATES_STORE, 'by-created');
    return tpls.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  } catch {
    return [];
  }
}

export async function saveCustomTemplate(tpl: DocumentTemplate): Promise<void> {
  try {
    const db = await getDB();
    await db.put(TEMPLATES_STORE, tpl);
  } catch (err) {
    throw mapStorageError(err);
  }
}

export async function deleteCustomTemplate(id: string): Promise<void> {
  try {
    const db = await getDB();
    await db.delete(TEMPLATES_STORE, id);
  } catch (err) {
    throw mapStorageError(err);
  }
}

export async function getStorageQuotaStatus(): Promise<{
  usageBytes: number;
  quotaBytes: number;
  percentUsed: number;
  nearLimit: boolean;
}> {
  if (typeof navigator === 'undefined' || !navigator.storage?.estimate) {
    return { usageBytes: 0, quotaBytes: 0, percentUsed: 0, nearLimit: false };
  }
  try {
    const est = await navigator.storage.estimate();
    const usageBytes = est.usage ?? 0;
    const quotaBytes = est.quota ?? 0;
    const percentUsed = quotaBytes > 0 ? Math.round((usageBytes / quotaBytes) * 100) : 0;
    return {
      usageBytes,
      quotaBytes,
      percentUsed,
      nearLimit: percentUsed >= 80,
    };
  } catch {
    return { usageBytes: 0, quotaBytes: 0, percentUsed: 0, nearLimit: false };
  }
}

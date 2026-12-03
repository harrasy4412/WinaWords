import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { LokalDocument } from '../types/document';

interface LokalDocDB extends DBSchema {
  documents: {
    key: string;
    value: LokalDocument;
    indexes: { 'by-updated': number };
  };
}

const DB_NAME = 'lokaldoc_db';
const DB_VERSION = 1;
const STORE_NAME = 'documents';

let dbPromise: Promise<IDBPDatabase<LokalDocDB>> | null = null;

function getDB(): Promise<IDBPDatabase<LokalDocDB>> {
  if (!dbPromise) {
    dbPromise = openDB<LokalDocDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          store.createIndex('by-updated', 'updatedAt');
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
      'Penyimpanan lokal browser penuh. Hapus beberapa dokumen lama atau kurangi ukuran gambar.',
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
    const docs = await db.getAllFromIndex(STORE_NAME, 'by-updated');
    return docs.sort((a, b) => b.updatedAt - a.updatedAt);
  } catch (err) {
    throw mapStorageError(err);
  }
}

export async function getDocumentById(id: string): Promise<LokalDocument | undefined> {
  try {
    const db = await getDB();
    return await db.get(STORE_NAME, id);
  } catch (err) {
    throw mapStorageError(err);
  }
}

export async function saveDocument(doc: LokalDocument): Promise<void> {
  try {
    const db = await getDB();
    await db.put(STORE_NAME, doc);
  } catch (err) {
    throw mapStorageError(err);
  }
}

export async function deleteDocumentById(id: string): Promise<void> {
  try {
    const db = await getDB();
    await db.delete(STORE_NAME, id);
  } catch (err) {
    throw mapStorageError(err);
  }
}

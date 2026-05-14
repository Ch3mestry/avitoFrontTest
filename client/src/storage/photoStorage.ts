const DB_NAME = 'avito-photos';
const DB_VERSION = 1;
const STORE = 'photos';

export interface StoredPhoto {
  id: string;
  itemId: string;
  blob: Blob;
  name: string;
  createdAt: number;
}

let dbPromise: Promise<IDBDatabase> | null = null;

function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: 'id' });
        store.createIndex('itemId', 'itemId', { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

  return dbPromise;
}

function tx(mode: IDBTransactionMode) {
  return openDB().then((db) => db.transaction(STORE, mode).objectStore(STORE));
}

export async function listPhotos(itemId: string): Promise<StoredPhoto[]> {
  const store = await tx('readonly');
  return new Promise((resolve, reject) => {
    const index = store.index('itemId');
    const request = index.getAll(itemId);
    request.onsuccess = () =>
      resolve(
        (request.result as StoredPhoto[]).sort((a, b) => a.createdAt - b.createdAt),
      );
    request.onerror = () => reject(request.error);
  });
}

export async function addPhoto(itemId: string, file: File): Promise<StoredPhoto> {
  const store = await tx('readwrite');
  const photo: StoredPhoto = {
    id: `${itemId}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    itemId,
    blob: file,
    name: file.name,
    createdAt: Date.now(),
  };
  return new Promise((resolve, reject) => {
    const request = store.add(photo);
    request.onsuccess = () => resolve(photo);
    request.onerror = () => reject(request.error);
  });
}

export async function deletePhoto(id: string): Promise<void> {
  const store = await tx('readwrite');
  return new Promise((resolve, reject) => {
    const request = store.delete(id);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function reassignPhotos(fromItemId: string, toItemId: string): Promise<void> {
  const store = await tx('readwrite');
  const index = store.index('itemId');
  return new Promise((resolve, reject) => {
    const request = index.openCursor(IDBKeyRange.only(fromItemId));
    request.onsuccess = () => {
      const cursor = request.result;
      if (cursor) {
        const value = cursor.value as StoredPhoto;
        const updated: StoredPhoto = {
          ...value,
          itemId: toItemId,
          id: value.id.replace(fromItemId, toItemId),
        };
        cursor.delete();
        store.add(updated);
        cursor.continue();
      } else {
        resolve();
      }
    };
    request.onerror = () => reject(request.error);
  });
}

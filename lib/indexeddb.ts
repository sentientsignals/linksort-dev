import { openDB, DBSchema, IDBPDatabase } from 'idb';

interface CardCache {
  id: string;
  title: string;
  description: string | null;
  thumbnail_url: string | null;
  type: string;
  platform: string | null;
  url: string | null;
  cached_at: number;
}

interface LinkSortDB extends DBSchema {
  cards: {
    key: string;
    value: CardCache;
    indexes: { 'by-cached-at': number };
  };
  thumbnails: {
    key: string;
    value: {
      url: string;
      blob: Blob;
      cached_at: number;
    };
    indexes: { 'by-cached-at': number };
  };
}

let dbPromise: Promise<IDBPDatabase<LinkSortDB>> | null = null;

async function getDB() {
  if (!dbPromise) {
    dbPromise = openDB<LinkSortDB>('linksort-cache', 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('cards')) {
          const cardStore = db.createObjectStore('cards', { keyPath: 'id' });
          cardStore.createIndex('by-cached-at', 'cached_at');
        }

        if (!db.objectStoreNames.contains('thumbnails')) {
          const thumbStore = db.createObjectStore('thumbnails', { keyPath: 'url' });
          thumbStore.createIndex('by-cached-at', 'cached_at');
        }
      },
    });
  }
  return dbPromise;
}

export async function cacheCard(card: Omit<CardCache, 'cached_at'>) {
  try {
    const db = await getDB();
    await db.put('cards', {
      ...card,
      cached_at: Date.now(),
    });
  } catch (error) {
    console.error('Failed to cache card:', error);
  }
}

export async function getCachedCard(id: string): Promise<CardCache | undefined> {
  try {
    const db = await getDB();
    return await db.get('cards', id);
  } catch (error) {
    console.error('Failed to get cached card:', error);
    return undefined;
  }
}

export async function getAllCachedCards(): Promise<CardCache[]> {
  try {
    const db = await getDB();
    return await db.getAll('cards');
  } catch (error) {
    console.error('Failed to get all cached cards:', error);
    return [];
  }
}

export async function cacheThumbnail(url: string, blob: Blob) {
  try {
    const db = await getDB();
    await db.put('thumbnails', {
      url,
      blob,
      cached_at: Date.now(),
    });
  } catch (error) {
    console.error('Failed to cache thumbnail:', error);
  }
}

export async function getCachedThumbnail(url: string): Promise<string | null> {
  try {
    const db = await getDB();
    const cached = await db.get('thumbnails', url);

    if (cached) {
      return URL.createObjectURL(cached.blob);
    }

    return null;
  } catch (error) {
    console.error('Failed to get cached thumbnail:', error);
    return null;
  }
}

export async function clearOldCache(maxAgeMs: number = 7 * 24 * 60 * 60 * 1000) {
  try {
    const db = await getDB();
    const cutoff = Date.now() - maxAgeMs;

    const cardTx = db.transaction('cards', 'readwrite');
    const cardIndex = cardTx.store.index('by-cached-at');
    let cardCursor = await cardIndex.openCursor(IDBKeyRange.upperBound(cutoff));

    while (cardCursor) {
      await cardCursor.delete();
      cardCursor = await cardCursor.continue();
    }

    await cardTx.done;

    const thumbTx = db.transaction('thumbnails', 'readwrite');
    const thumbIndex = thumbTx.store.index('by-cached-at');
    let thumbCursor = await thumbIndex.openCursor(IDBKeyRange.upperBound(cutoff));

    while (thumbCursor) {
      await thumbCursor.delete();
      thumbCursor = await thumbCursor.continue();
    }

    await thumbTx.done;
  } catch (error) {
    console.error('Failed to clear old cache:', error);
  }
}

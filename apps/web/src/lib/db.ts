import { openDB, type DBSchema, type IDBPDatabase } from 'idb';

interface StockIQDB extends DBSchema {
  pendingSales: {
    key: string;
    value: {
      id: string;
      data: any;
      timestamp: number;
    };
  };
  pendingExpenses: {
    key: string;
    value: {
      id: string;
      data: any;
      timestamp: number;
    };
  };
  cachedProducts: {
    key: string;
    value: {
      id: string;
      data: any;
      updatedAt: number;
    };
  };
}

let dbPromise: Promise<IDBPDatabase<StockIQDB>> | null = null;

export async function getDB() {
  if (!dbPromise) {
    dbPromise = openDB<StockIQDB>('stockiq-db', 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('pendingSales')) {
          db.createObjectStore('pendingSales', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('pendingExpenses')) {
          db.createObjectStore('pendingExpenses', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('cachedProducts')) {
          db.createObjectStore('cachedProducts', { keyPath: 'id' });
        }
      },
    });
  }
  return dbPromise;
}

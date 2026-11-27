import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import {
  DEFAULT_USER_PREFERENCES,
  type CheckmateProgress,
  type GameReviewRecord,
  type OpeningProgress,
  type PuzzleAttemptOutcome,
  type PuzzleStats,
  type UserPreferences,
} from '../domain';
import { createMemoryStorage } from './memoryStorage';
import {
  applyPuzzleAttempt,
  emptyCheckmateProgress,
  emptyOpeningProgress,
  normalizeCheckmateProgress,
  normalizeGameReviewRecord,
  normalizeOpeningProgress,
  normalizePreferences,
  normalizePuzzleStats,
} from './normalize';
import type { StorageRepository } from './StorageRepository';

export const PREFERENCES_STORAGE_KEY = 'magnum-chess:preferences:v1';
export const DEFAULT_DB_NAME = 'magnum-chess-db';
export const DB_VERSION = 2;
const PUZZLE_STATS_KEY = 'singleton';

interface MagnumChessDB extends DBSchema {
  gameReviews: {
    key: string;
    value: GameReviewRecord;
    indexes: { 'by-updatedAt': string };
  };
  openingProgress: {
    key: string;
    value: OpeningProgress;
  };
  puzzleStats: {
    key: string;
    value: PuzzleStats;
  };
  checkmateProgress: {
    key: string;
    value: CheckmateProgress;
  };
}

export function readStoredPreferencesSync(): UserPreferences {
  try {
    const raw = window.localStorage.getItem(PREFERENCES_STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_USER_PREFERENCES };
    }
    return normalizePreferences(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_USER_PREFERENCES };
  }
}

function writeStoredPreferencesSync(preferences: UserPreferences): void {
  try {
    window.localStorage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(preferences));
  } catch {
    // Gracefully ignore storage quota or privacy-mode errors
  }
}

export interface BrowserStorageOptions {
  dbName?: string;
}

export function createBrowserStorage(options: BrowserStorageOptions = {}): StorageRepository {
  const dbName = options.dbName ?? DEFAULT_DB_NAME;
  let dbPromise: Promise<IDBPDatabase<MagnumChessDB>> | null = null;
  // Once IndexedDB fails to open, keep everything in memory for this session so the app never
  // hangs on a rejected database and records are not split across two stores.
  let fallback: StorageRepository | null = null;

  /** Open the database, rejecting instead of waiting when another tab blocks the upgrade. */
  const openDatabase = () =>
    new Promise<IDBPDatabase<MagnumChessDB>>((resolve, reject) => {
      let abandoned = false;
      openDB<MagnumChessDB>(dbName, DB_VERSION, {
        upgrade(db) {
          if (!db.objectStoreNames.contains('gameReviews')) {
            const store = db.createObjectStore('gameReviews', { keyPath: 'id' });
            store.createIndex('by-updatedAt', 'updatedAt');
          }
          if (!db.objectStoreNames.contains('openingProgress')) {
            db.createObjectStore('openingProgress', { keyPath: 'courseId' });
          }
          if (!db.objectStoreNames.contains('puzzleStats')) {
            db.createObjectStore('puzzleStats');
          }
          if (!db.objectStoreNames.contains('checkmateProgress')) {
            db.createObjectStore('checkmateProgress', { keyPath: 'patternId' });
          }
        },
        blocked() {
          abandoned = true;
          reject(new Error('IndexedDB upgrade blocked by another open tab'));
        },
        blocking(_currentVersion, _blockedVersion, event) {
          // Never hold up another tab's upgrade.
          (event.target as IDBDatabase | null)?.close();
          dbPromise = null;
        },
        terminated() {
          // The browser closed the connection; reopen on the next call.
          dbPromise = null;
        },
      }).then((db) => {
        // A blocked request still succeeds once the other tab lets go; don't leak it.
        if (abandoned) db.close();
        else resolve(db);
      }, reject);
    });

  /** Resolve the open database, or `null` when this session runs on the in-memory fallback. */
  const getDb = async (): Promise<IDBPDatabase<MagnumChessDB> | null> => {
    if (fallback) {
      return null;
    }
    if (typeof indexedDB === 'undefined') {
      fallback = createMemoryStorage();
      return null;
    }
    try {
      dbPromise ??= openDatabase();
      return await dbPromise;
    } catch {
      dbPromise = null;
      fallback ??= createMemoryStorage();
      return null;
    }
  };

  const memory = () => fallback as StorageRepository;

  return {
    async getPreferences() {
      return readStoredPreferencesSync();
    },

    async savePreferences(patch) {
      const current = readStoredPreferencesSync();
      const next = normalizePreferences({ ...current, ...patch });
      writeStoredPreferencesSync(next);
      return next;
    },

    async listGameReviews() {
      const db = await getDb();
      if (!db) return memory().listGameReviews();
      const records = (await db.getAll('gameReviews'))
        .map(normalizeGameReviewRecord)
        .filter((record): record is GameReviewRecord => record !== null);
      return records.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    },

    async getGameReview(id) {
      const db = await getDb();
      if (!db) return memory().getGameReview(id);
      return normalizeGameReviewRecord(await db.get('gameReviews', id));
    },

    async saveGameReview(record) {
      const db = await getDb();
      if (!db) return memory().saveGameReview(record);
      await db.put('gameReviews', record);
    },

    async deleteGameReview(id) {
      const db = await getDb();
      if (!db) return memory().deleteGameReview(id);
      await db.delete('gameReviews', id);
    },

    async listOpeningProgress() {
      const db = await getDb();
      if (!db) return memory().listOpeningProgress();
      return (await db.getAll('openingProgress'))
        .map((item) => normalizeOpeningProgress(item))
        .filter((item): item is OpeningProgress => item !== null);
    },

    async getOpeningProgress(courseId) {
      const db = await getDb();
      if (!db) return memory().getOpeningProgress(courseId);
      return normalizeOpeningProgress(await db.get('openingProgress', courseId), courseId);
    },

    async saveOpeningProgress(progress) {
      const db = await getDb();
      if (!db) return memory().saveOpeningProgress(progress);
      await db.put('openingProgress', progress);
    },

    async updateOpeningProgress(courseId, updater) {
      const db = await getDb();
      if (!db) return memory().updateOpeningProgress(courseId, updater);
      const tx = db.transaction('openingProgress', 'readwrite');
      const update = async () => {
        const current =
          normalizeOpeningProgress(await tx.store.get(courseId), courseId) ??
          emptyOpeningProgress(courseId);
        const next = updater(current);
        if (next !== current) await tx.store.put(next);
        return next;
      };
      const [next] = await Promise.all([update(), tx.done]);
      return next;
    },

    async listCheckmateProgress() {
      const db = await getDb();
      if (!db) return memory().listCheckmateProgress();
      return (await db.getAll('checkmateProgress'))
        .map((item) => normalizeCheckmateProgress(item))
        .filter((item): item is CheckmateProgress => item !== null);
    },

    async getCheckmateProgress(patternId) {
      const db = await getDb();
      if (!db) return memory().getCheckmateProgress(patternId);
      return normalizeCheckmateProgress(await db.get('checkmateProgress', patternId), patternId);
    },

    async saveCheckmateProgress(progress) {
      const db = await getDb();
      if (!db) return memory().saveCheckmateProgress(progress);
      await db.put('checkmateProgress', progress);
    },

    async updateCheckmateProgress(patternId, updater) {
      const db = await getDb();
      if (!db) return memory().updateCheckmateProgress(patternId, updater);
      const tx = db.transaction('checkmateProgress', 'readwrite');
      const update = async () => {
        const current =
          normalizeCheckmateProgress(await tx.store.get(patternId), patternId) ??
          emptyCheckmateProgress(patternId);
        const next = updater(current);
        if (next !== current) {
          const pinned = next.patternId === patternId ? next : { ...next, patternId };
          await tx.store.put(pinned);
          return pinned;
        }
        return next;
      };
      const [next] = await Promise.all([update(), tx.done]);
      return next;
    },

    async getPuzzleStats() {
      const db = await getDb();
      if (!db) return memory().getPuzzleStats();
      const stored = await db.get('puzzleStats', PUZZLE_STATS_KEY);
      return normalizePuzzleStats(stored);
    },

    async recordPuzzleAttempt(outcome: PuzzleAttemptOutcome) {
      const db = await getDb();
      if (!db) return memory().recordPuzzleAttempt(outcome);
      const tx = db.transaction('puzzleStats', 'readwrite');
      const current = normalizePuzzleStats(await tx.store.get(PUZZLE_STATS_KEY));
      const next = applyPuzzleAttempt(current, outcome);
      await tx.store.put(next, PUZZLE_STATS_KEY);
      await tx.done;
      return next;
    },

    async savePuzzleStats(stats) {
      const db = await getDb();
      if (!db) return memory().savePuzzleStats(stats);
      await db.put('puzzleStats', normalizePuzzleStats(stats), PUZZLE_STATS_KEY);
    },
  };
}

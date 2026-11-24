import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import {
  DEFAULT_USER_PREFERENCES,
  type GameReviewRecord,
  type OpeningProgress,
  type PuzzleAttemptOutcome,
  type PuzzleStats,
  type UserPreferences,
} from '../domain';
import { applyPuzzleAttempt, normalizePreferences, normalizePuzzleStats } from './normalize';
import type { StorageRepository } from './StorageRepository';

export const PREFERENCES_STORAGE_KEY = 'magnum-chess:preferences:v1';
export const DEFAULT_DB_NAME = 'magnum-chess-db';
export const DB_VERSION = 1;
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

  const getDb = () => {
    if (!dbPromise) {
      dbPromise = openDB<MagnumChessDB>(dbName, DB_VERSION, {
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
        },
      });
    }
    return dbPromise;
  };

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
      const records = await db.getAll('gameReviews');
      return records.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    },

    async getGameReview(id) {
      const db = await getDb();
      return (await db.get('gameReviews', id)) ?? null;
    },

    async saveGameReview(record) {
      const db = await getDb();
      await db.put('gameReviews', record);
    },

    async deleteGameReview(id) {
      const db = await getDb();
      await db.delete('gameReviews', id);
    },

    async listOpeningProgress() {
      const db = await getDb();
      return db.getAll('openingProgress');
    },

    async getOpeningProgress(courseId) {
      const db = await getDb();
      return (await db.get('openingProgress', courseId)) ?? null;
    },

    async saveOpeningProgress(progress) {
      const db = await getDb();
      await db.put('openingProgress', progress);
    },

    async getPuzzleStats() {
      const db = await getDb();
      const stored = await db.get('puzzleStats', PUZZLE_STATS_KEY);
      return normalizePuzzleStats(stored);
    },

    async recordPuzzleAttempt(outcome: PuzzleAttemptOutcome) {
      const db = await getDb();
      const current = normalizePuzzleStats(await db.get('puzzleStats', PUZZLE_STATS_KEY));
      const next = applyPuzzleAttempt(current, outcome);
      await db.put('puzzleStats', next, PUZZLE_STATS_KEY);
      return next;
    },

    async savePuzzleStats(stats) {
      const db = await getDb();
      await db.put('puzzleStats', normalizePuzzleStats(stats), PUZZLE_STATS_KEY);
    },
  };
}

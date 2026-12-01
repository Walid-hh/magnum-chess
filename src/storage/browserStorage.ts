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
import { createAbortError } from '../engine';
import { createMemoryStorage } from './memoryStorage';
import {
  applyPuzzleAttempt,
  emptyCheckmateProgress,
  emptyOpeningProgress,
  mergeRetryCompletedPlies,
  normalizeCheckmateProgress,
  normalizeGameReviewRecord,
  normalizeOpeningProgress,
  normalizePreferences,
  normalizePuzzleStats,
} from './normalize';
import type { StorageModeListener, StorageRepository } from './StorageRepository';

export const PREFERENCES_STORAGE_KEY = 'magnum-chess:preferences:v1';
export const DEFAULT_DB_NAME = 'magnum-chess-db';
export const DB_VERSION = 2;
const PUZZLE_STATS_KEY = 'singleton';
/** Waits before each retry of a failed IndexedDB open. */
const OPEN_RETRY_DELAYS_MS = [50, 200];
/** How long a blocked upgrade may wait for the other tab to close its connection. */
const BLOCKED_GRACE_MS = 1_000;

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

class BlockedUpgradeError extends Error {
  constructor() {
    super('IndexedDB upgrade blocked by another open tab');
    this.name = 'BlockedUpgradeError';
  }
}

/** Failures another attempt cannot fix: a newer database, or a block that outlasted its grace. */
function isPermanentOpenError(error: unknown): boolean {
  const name = (error as { name?: unknown } | null)?.name;
  return name === 'VersionError' || name === 'BlockedUpgradeError';
}

export function createBrowserStorage(options: BrowserStorageOptions = {}): StorageRepository {
  const dbName = options.dbName ?? DEFAULT_DB_NAME;
  let dbPromise: Promise<IDBPDatabase<MagnumChessDB>> | null = null;
  // Once IndexedDB keeps failing to open, keep everything in memory for this session so the app
  // never hangs on a rejected database and records are not split across two stores.
  let fallback: StorageRepository | null = null;
  const modeListeners = new Set<StorageModeListener>();

  const enterFallback = (reason: string) => {
    if (fallback) return;
    fallback = createMemoryStorage();
    for (const listener of [...modeListeners]) {
      try {
        listener('memory', reason);
      } catch {
        // A failing listener must not fail the storage call that triggered the fallback.
      }
    }
  };

  /** Open the database, rejecting if another tab keeps the upgrade blocked. */
  const openDatabase = () =>
    new Promise<IDBPDatabase<MagnumChessDB>>((resolve, reject) => {
      let abandoned = false;
      let blockedTimer: ReturnType<typeof setTimeout> | undefined;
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
          // Wait on this request: a second one would only queue behind it.
          blockedTimer ??= setTimeout(() => {
            abandoned = true;
            reject(new BlockedUpgradeError());
          }, BLOCKED_GRACE_MS);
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
      })
        .then((db) => {
          // A blocked request still succeeds once the other tab lets go; don't leak it.
          if (abandoned) db.close();
          else resolve(db);
        }, reject)
        .finally(() => clearTimeout(blockedTimer));
    });

  /** Open the database, retrying failures that may be transient. */
  const openWithRetry = async () => {
    for (let attempt = 0; ; attempt++) {
      try {
        return await openDatabase();
      } catch (error) {
        const delay = OPEN_RETRY_DELAYS_MS[attempt];
        if (delay === undefined || isPermanentOpenError(error)) throw error;
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  };

  /** Resolve the open database, or `null` when this session runs on the in-memory fallback. */
  const getDb = async (): Promise<IDBPDatabase<MagnumChessDB> | null> => {
    if (fallback) {
      return null;
    }
    if (typeof indexedDB === 'undefined') {
      enterFallback('IndexedDB is not available in this browser');
      return null;
    }
    try {
      dbPromise ??= openWithRetry();
      return await dbPromise;
    } catch (error) {
      dbPromise = null;
      enterFallback(error instanceof Error ? error.message : 'IndexedDB could not be opened');
      return null;
    }
  };

  const memory = () => fallback as StorageRepository;

  return {
    getStorageMode: () => (fallback || typeof indexedDB === 'undefined' ? 'memory' : 'indexeddb'),

    subscribeStorageMode(listener) {
      modeListeners.add(listener);
      return () => {
        modeListeners.delete(listener);
      };
    },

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

    async saveGameReview(record, options) {
      const signal = options?.signal;
      if (signal?.aborted) throw createAbortError();
      const db = await getDb();
      if (!db) return memory().saveGameReview(record, options);
      // The signal may have aborted while the database was opening.
      if (signal?.aborted) throw createAbortError();
      const tx = db.transaction('gameReviews', 'readwrite');
      const abort = () => {
        try {
          tx.abort();
        } catch {
          // Already committing or finished: the write can no longer be taken back here.
        }
      };
      signal?.addEventListener('abort', abort, { once: true });
      const write = async () => {
        // Overlapping readwrite transactions run one after another, even across tabs, so nothing
        // can be written between this read and the put.
        const existing = options?.mergeRetryCompletedPlies
          ? normalizeGameReviewRecord(await tx.store.get(record.id))
          : null;
        await tx.store.put(existing ? mergeRetryCompletedPlies(record, existing) : record);
      };
      try {
        await Promise.all([write(), tx.done]);
      } catch (error) {
        throw signal?.aborted ? createAbortError() : error;
      } finally {
        signal?.removeEventListener('abort', abort);
      }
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
      const update = async () => {
        const current = normalizePuzzleStats(await tx.store.get(PUZZLE_STATS_KEY));
        const next = applyPuzzleAttempt(current, outcome);
        await tx.store.put(next, PUZZLE_STATS_KEY);
        return next;
      };
      // Watching `tx.done` alongside the write keeps a failed transaction from going unhandled.
      const [next] = await Promise.all([update(), tx.done]);
      return next;
    },

    async savePuzzleStats(stats) {
      const db = await getDb();
      if (!db) return memory().savePuzzleStats(stats);
      await db.put('puzzleStats', normalizePuzzleStats(stats), PUZZLE_STATS_KEY);
    },
  };
}

import {
  DEFAULT_PUZZLE_STATS,
  DEFAULT_USER_PREFERENCES,
  type CheckmateProgress,
  type GameReviewRecord,
  type OpeningProgress,
  type PuzzleAttemptOutcome,
  type PuzzleStats,
  type UserPreferences,
} from '../domain';
import { createAbortError } from '../engine';
import {
  applyPuzzleAttempt,
  emptyCheckmateProgress,
  emptyOpeningProgress,
  mergeRetryCompletedPlies,
  normalizeCheckmateProgress,
  normalizeGameReviewRecord,
  normalizePreferences,
  normalizePuzzleStats,
} from './normalize';
import type { StorageRepository } from './StorageRepository';

function clone<T>(value: T): T {
  return structuredClone(value);
}

export interface MemoryStorageInitialState {
  preferences?: Partial<UserPreferences>;
  gameReviews?: GameReviewRecord[];
  openingProgress?: OpeningProgress[];
  checkmateProgress?: CheckmateProgress[];
  puzzleStats?: Partial<PuzzleStats>;
}

export function createMemoryStorage(initial: MemoryStorageInitialState = {}): StorageRepository {
  let preferences: UserPreferences = normalizePreferences({
    ...DEFAULT_USER_PREFERENCES,
    ...initial.preferences,
  });

  const gameReviews = new Map<string, GameReviewRecord>(
    (initial.gameReviews ?? []).map((record) => [record.id, clone(record)]),
  );

  const openingProgress = new Map<string, OpeningProgress>(
    (initial.openingProgress ?? []).map((item) => [item.courseId, clone(item)]),
  );

  const checkmateProgress = new Map<string, CheckmateProgress>(
    (initial.checkmateProgress ?? [])
      .map((item) => normalizeCheckmateProgress(item))
      .filter((item): item is CheckmateProgress => item !== null)
      .map((item) => [item.patternId, item]),
  );

  let puzzleStats: PuzzleStats = normalizePuzzleStats({
    ...DEFAULT_PUZZLE_STATS,
    ...initial.puzzleStats,
  });

  return {
    getStorageMode: () => 'memory',
    // Memory storage never changes mode.
    subscribeStorageMode: () => () => {},

    async getPreferences() {
      return clone(preferences);
    },

    async savePreferences(patch) {
      preferences = normalizePreferences({ ...preferences, ...patch });
      return clone(preferences);
    },

    async listGameReviews() {
      return [...gameReviews.values()]
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .map(clone);
    },

    async getGameReview(id) {
      const found = gameReviews.get(id);
      return found ? clone(found) : null;
    },

    async saveGameReview(record, options) {
      if (options?.signal?.aborted) throw createAbortError();
      // Synchronous read-modify-write: no other call can interleave between get and set.
      const existing = options?.mergeRetryCompletedPlies
        ? normalizeGameReviewRecord(gameReviews.get(record.id))
        : null;
      gameReviews.set(
        record.id,
        clone(existing ? mergeRetryCompletedPlies(record, existing) : record),
      );
    },

    async deleteGameReview(id) {
      gameReviews.delete(id);
    },

    async listOpeningProgress() {
      return [...openingProgress.values()].map(clone);
    },

    async getOpeningProgress(courseId) {
      const found = openingProgress.get(courseId);
      return found ? clone(found) : null;
    },

    async saveOpeningProgress(progress) {
      openingProgress.set(progress.courseId, clone(progress));
    },

    async updateOpeningProgress(courseId, updater) {
      // Synchronous read-modify-write: no other call can interleave between get and set.
      const stored = openingProgress.get(courseId);
      const current = stored ? clone(stored) : emptyOpeningProgress(courseId);
      const next = updater(current);
      if (next !== current) {
        openingProgress.set(courseId, clone(next));
      }
      return clone(next);
    },

    async listCheckmateProgress() {
      return [...checkmateProgress.values()].map(clone);
    },

    async getCheckmateProgress(patternId) {
      const found = checkmateProgress.get(patternId);
      return found ? clone(found) : null;
    },

    async saveCheckmateProgress(progress) {
      checkmateProgress.set(progress.patternId, clone(progress));
    },

    async updateCheckmateProgress(patternId, updater) {
      // Synchronous read-modify-write: no other call can interleave between get and set.
      const stored = checkmateProgress.get(patternId);
      const current = stored ? clone(stored) : emptyCheckmateProgress(patternId);
      const next = updater(current);
      if (next !== current) {
        const pinned = next.patternId === patternId ? next : { ...next, patternId };
        checkmateProgress.set(patternId, clone(pinned));
        return clone(pinned);
      }
      return clone(next);
    },

    async getPuzzleStats() {
      return clone(puzzleStats);
    },

    async recordPuzzleAttempt(outcome: PuzzleAttemptOutcome) {
      puzzleStats = applyPuzzleAttempt(puzzleStats, outcome);
      return clone(puzzleStats);
    },

    async savePuzzleStats(stats) {
      puzzleStats = normalizePuzzleStats(clone(stats));
    },
  };
}

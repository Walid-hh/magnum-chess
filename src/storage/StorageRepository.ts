import type {
  CheckmateProgress,
  GameReviewRecord,
  OpeningProgress,
  PuzzleAttemptOutcome,
  PuzzleStats,
  UserPreferences,
} from '../domain';

/** `memory` means records last only for this session. */
export type StorageMode = 'indexeddb' | 'memory';

export type StorageModeListener = (mode: StorageMode, reason?: string) => void;

export interface SaveGameReviewOptions {
  /** Abort the write; see `saveGameReview`. */
  signal?: AbortSignal;
  /**
   * Keep the `retryCompletedPlies` already stored for this record, merged with the new ones in one
   * atomic step, so a save never drops Retry Drill positions solved in another tab.
   */
  mergeRetryCompletedPlies?: boolean;
}

export interface StorageRepository {
  /** Where records are currently kept. */
  getStorageMode?: () => StorageMode;
  /**
   * Be told when the storage mode changes; returns an unsubscribe function. Read `getStorageMode`
   * for the current value, as past changes are not replayed.
   */
  subscribeStorageMode?: (listener: StorageModeListener) => () => void;

  getPreferences(): Promise<UserPreferences>;
  savePreferences(patch: Partial<UserPreferences>): Promise<UserPreferences>;

  listGameReviews(): Promise<GameReviewRecord[]>;
  getGameReview(id: string): Promise<GameReviewRecord | null>;
  /**
   * Create or replace one Game Review. When `signal` aborts before the write has committed, nothing
   * is written and the call rejects with an `AbortError`.
   */
  saveGameReview(record: GameReviewRecord, options?: SaveGameReviewOptions): Promise<void>;
  deleteGameReview(id: string): Promise<void>;

  listOpeningProgress(): Promise<OpeningProgress[]>;
  getOpeningProgress(courseId: string): Promise<OpeningProgress | null>;
  saveOpeningProgress(progress: OpeningProgress): Promise<void>;
  /**
   * Read-modify-write one course's progress atomically. `updater` receives the stored progress
   * (or an empty record) and returns the next one; returning the same object skips the write.
   */
  updateOpeningProgress(
    courseId: string,
    updater: (current: OpeningProgress) => OpeningProgress,
  ): Promise<OpeningProgress>;

  listCheckmateProgress(): Promise<CheckmateProgress[]>;
  getCheckmateProgress(patternId: string): Promise<CheckmateProgress | null>;
  saveCheckmateProgress(progress: CheckmateProgress): Promise<void>;
  /**
   * Read-modify-write one Checkmate Pattern's progress atomically. `updater` receives the stored
   * progress (or an empty record) and returns the next one; returning the same object skips the
   * write.
   */
  updateCheckmateProgress(
    patternId: string,
    updater: (current: CheckmateProgress) => CheckmateProgress,
  ): Promise<CheckmateProgress>;

  getPuzzleStats(): Promise<PuzzleStats>;
  recordPuzzleAttempt(outcome: PuzzleAttemptOutcome): Promise<PuzzleStats>;
  savePuzzleStats(stats: PuzzleStats): Promise<void>;
}

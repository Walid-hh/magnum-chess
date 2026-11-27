import type {
  CheckmateProgress,
  GameReviewRecord,
  OpeningProgress,
  PuzzleAttemptOutcome,
  PuzzleStats,
  UserPreferences,
} from '../domain';

export interface StorageRepository {
  getPreferences(): Promise<UserPreferences>;
  savePreferences(patch: Partial<UserPreferences>): Promise<UserPreferences>;

  listGameReviews(): Promise<GameReviewRecord[]>;
  getGameReview(id: string): Promise<GameReviewRecord | null>;
  saveGameReview(record: GameReviewRecord): Promise<void>;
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

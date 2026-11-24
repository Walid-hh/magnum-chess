import type {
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

  getPuzzleStats(): Promise<PuzzleStats>;
  recordPuzzleAttempt(outcome: PuzzleAttemptOutcome): Promise<PuzzleStats>;
  savePuzzleStats(stats: PuzzleStats): Promise<void>;
}

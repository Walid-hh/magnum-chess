import type { Key } from 'chessground/types';
import type { AppThemeId, BoardThemeId, PieceSetId } from './appearance';

export const WORKSPACE_IDS = [
  'training-hub',
  'analysis',
  'openings',
  'checkmates',
  'puzzles',
  'bots',
] as const;

export type WorkspaceId = (typeof WORKSPACE_IDS)[number];

export const SKILL_LEVELS = ['Beginner', 'Intermediate', 'Advanced'] as const;

export type SkillLevel = (typeof SKILL_LEVELS)[number];

export const MOVE_CLASSIFICATIONS = [
  'Book',
  'Brilliant',
  'Best',
  'Good',
  'Inaccuracy',
  'Mistake',
  'Miss',
  'Blunder',
] as const;

export type MoveClassification = (typeof MOVE_CLASSIFICATIONS)[number];

export type Side = 'white' | 'black';

export type ThemeMode = 'dark' | 'light';

export type BoardOrientation = Side;

export type PromotionPiece = 'q' | 'r' | 'b' | 'n';

export type BrushColor = 'green' | 'red' | 'blue' | 'yellow';

export interface BoardArrow {
  orig: Key;
  dest: Key;
  brush?: BrushColor;
}

export interface BoardSquareHighlight {
  square: Key;
  brush?: BrushColor;
}

export interface UserPreferences {
  /** Color Mode of the active App Theme. */
  theme: ThemeMode;
  appTheme: AppThemeId;
  /** Explicit Board Theme override; `null` follows the App Theme's default Board Theme. */
  boardTheme: BoardThemeId | null;
  pieceSet: PieceSetId;
  /** Explicit desktop rail choice; `null` lets the viewport width decide. */
  sidebarCollapsed: boolean | null;
  showCoordinates: boolean;
  /** Per-square algebraic labels on the board, independent of `showCoordinates`. */
  showSquareCoordinates: boolean;
  soundEnabled: boolean;
  defaultBoardOrientation: BoardOrientation;
}

export const DEFAULT_USER_PREFERENCES: UserPreferences = {
  theme: 'dark',
  appTheme: 'atelier-indigo',
  boardTheme: null,
  pieceSet: 'classic',
  sidebarCollapsed: null,
  showCoordinates: true,
  showSquareCoordinates: false,
  soundEnabled: true,
  defaultBoardOrientation: 'white',
};

export interface EvaluatedMove {
  ply: number;
  san: string;
  uci: string;
  fen: string;
  classification: MoveClassification;
  evalCp: number | null;
  mateIn: number | null;
  bestMoveUci?: string;
  bestMoveSan?: string;
  cpLoss?: number;
}

export type GameSource = 'pgn' | 'fen' | 'manual' | 'chesscom' | 'lichess';

export interface GameReviewRecord {
  id: string;
  title: string;
  pgn: string;
  createdAt: string;
  updatedAt: string;
  whitePlayer?: string;
  blackPlayer?: string;
  /** Public Chess.com avatar; only trusted HTTPS Chess.com URLs survive storage reads. */
  whiteAvatarUrl?: string;
  blackAvatarUrl?: string;
  result?: string;
  source?: GameSource;
  /** ECO code and name of the deepest opening-book position reached, e.g. `C50 Italian Game`. */
  opening?: string;
  whiteAccuracy?: number;
  blackAccuracy?: number;
  moves: EvaluatedMove[];
  retryCompletedPlies: number[];
}

export interface OpeningProgress {
  courseId: string;
  bookmarked: boolean;
  completedLineIds: string[];
  drilledLineIds: string[];
  /** Opening Move Quiz question IDs answered correctly at least once. */
  masteredQuizQuestionIds: string[];
  lastStudiedAt?: string;
}

export interface CheckmateProgress {
  patternId: string;
  bookmarked: boolean;
  /** The Learn Mode walkthrough has reached the checkmate move. */
  learned: boolean;
  /** Drill Mode exercise IDs solved at least once. */
  drilledExerciseIds: string[];
  lastStudiedAt?: string;
}

export interface PuzzleStats {
  solvedClean: number;
  solvedAssisted: number;
  failedAttempts: number;
  currentStreak: number;
  bestStreak: number;
  solvedPuzzleIds: string[];
  assistedPuzzleIds: string[];
  lastPlayedAt?: string;
}

export const DEFAULT_PUZZLE_STATS: PuzzleStats = {
  solvedClean: 0,
  solvedAssisted: 0,
  failedAttempts: 0,
  currentStreak: 0,
  bestStreak: 0,
  solvedPuzzleIds: [],
  assistedPuzzleIds: [],
};

export type PuzzleAttemptResult = 'clean' | 'assisted' | 'failed';

export interface PuzzleAttemptOutcome {
  puzzleId: string;
  result: PuzzleAttemptResult;
  timestamp?: string;
}

export interface CrossModeHandoff {
  fen: string;
  pgn?: string;
  orientation?: BoardOrientation;
  sourceWorkspace: WorkspaceId;
  /** Workspace meant to consume this handoff; others ignore it. */
  targetWorkspace?: WorkspaceId;
  label?: string;
  /** Saved Game Review to reopen in the Analysis workspace. */
  reviewId?: string;
  /** With `reviewId`: start a Retry Drill on that Game Review for this side right away. */
  startRetryDrill?: Side | 'both';
  /** Opening Course to open directly in the Openings workspace. */
  courseId?: string;
  /** Checkmate Pattern to open directly in the Checkmate Patterns workspace. */
  patternId?: string;
  /** Bot to pre-select in the Bots workspace. */
  botId?: string;
  /** Puzzle pack to load in the Puzzles workspace. */
  puzzlePack?: 'mixed' | 'classics';
  /** Puzzle theme key (e.g. `fork`) to filter the Puzzles workspace by. */
  puzzleTheme?: string;
}

export const STARTING_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

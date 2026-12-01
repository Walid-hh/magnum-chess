import {
  DEFAULT_PUZZLE_STATS,
  MOVE_CLASSIFICATIONS,
  type CheckmateProgress,
  type EvaluatedMove,
  type GameReviewRecord,
  type GameSource,
  type OpeningProgress,
  DEFAULT_USER_PREFERENCES,
  isAppThemeId,
  isBoardThemeId,
  isPieceSetId,
  isTrustedChesscomAvatarUrl,
  type PuzzleAttemptOutcome,
  type PuzzleStats,
  type UserPreferences,
} from '../domain';

export function normalizePreferences(raw: unknown): UserPreferences {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_USER_PREFERENCES };
  }
  const input = raw as Record<string, unknown>;
  return {
    theme:
      input.theme === 'light' || input.theme === 'dark'
        ? input.theme
        : DEFAULT_USER_PREFERENCES.theme,
    appTheme: isAppThemeId(input.appTheme) ? input.appTheme : DEFAULT_USER_PREFERENCES.appTheme,
    boardTheme: isBoardThemeId(input.boardTheme)
      ? input.boardTheme
      : DEFAULT_USER_PREFERENCES.boardTheme,
    pieceSet: isPieceSetId(input.pieceSet) ? input.pieceSet : DEFAULT_USER_PREFERENCES.pieceSet,
    sidebarCollapsed:
      typeof input.sidebarCollapsed === 'boolean'
        ? input.sidebarCollapsed
        : DEFAULT_USER_PREFERENCES.sidebarCollapsed,
    showCoordinates:
      typeof input.showCoordinates === 'boolean'
        ? input.showCoordinates
        : DEFAULT_USER_PREFERENCES.showCoordinates,
    showSquareCoordinates:
      typeof input.showSquareCoordinates === 'boolean'
        ? input.showSquareCoordinates
        : DEFAULT_USER_PREFERENCES.showSquareCoordinates,
    soundEnabled:
      typeof input.soundEnabled === 'boolean'
        ? input.soundEnabled
        : DEFAULT_USER_PREFERENCES.soundEnabled,
    defaultBoardOrientation:
      input.defaultBoardOrientation === 'white' || input.defaultBoardOrientation === 'black'
        ? input.defaultBoardOrientation
        : DEFAULT_USER_PREFERENCES.defaultBoardOrientation,
  };
}

export function normalizePuzzleStats(raw: unknown): PuzzleStats {
  if (!raw || typeof raw !== 'object') {
    return {
      ...DEFAULT_PUZZLE_STATS,
      solvedPuzzleIds: [],
      assistedPuzzleIds: [],
    };
  }
  const input = raw as Record<string, unknown>;
  return {
    solvedClean: typeof input.solvedClean === 'number' ? input.solvedClean : 0,
    solvedAssisted: typeof input.solvedAssisted === 'number' ? input.solvedAssisted : 0,
    failedAttempts: typeof input.failedAttempts === 'number' ? input.failedAttempts : 0,
    currentStreak: typeof input.currentStreak === 'number' ? input.currentStreak : 0,
    bestStreak: typeof input.bestStreak === 'number' ? input.bestStreak : 0,
    solvedPuzzleIds: Array.isArray(input.solvedPuzzleIds)
      ? input.solvedPuzzleIds.filter((id): id is string => typeof id === 'string')
      : [],
    assistedPuzzleIds: Array.isArray(input.assistedPuzzleIds)
      ? input.assistedPuzzleIds.filter((id): id is string => typeof id === 'string')
      : [],
    ...(typeof input.lastPlayedAt === 'string' ? { lastPlayedAt: input.lastPlayedAt } : {}),
  };
}

export function applyPuzzleAttempt(
  current: PuzzleStats,
  outcome: PuzzleAttemptOutcome,
): PuzzleStats {
  const timestamp = outcome.timestamp ?? new Date().toISOString();
  const solvedPuzzleIds = [...current.solvedPuzzleIds];
  const assistedPuzzleIds = [...current.assistedPuzzleIds];

  if (outcome.result === 'clean') {
    if (!solvedPuzzleIds.includes(outcome.puzzleId)) {
      solvedPuzzleIds.push(outcome.puzzleId);
    }
    const currentStreak = current.currentStreak + 1;
    return {
      ...current,
      solvedClean: current.solvedClean + 1,
      currentStreak,
      bestStreak: Math.max(current.bestStreak, currentStreak),
      solvedPuzzleIds,
      assistedPuzzleIds,
      lastPlayedAt: timestamp,
    };
  }

  if (outcome.result === 'assisted') {
    if (!assistedPuzzleIds.includes(outcome.puzzleId)) {
      assistedPuzzleIds.push(outcome.puzzleId);
    }
    const currentStreak = current.currentStreak + 1;
    return {
      ...current,
      solvedAssisted: current.solvedAssisted + 1,
      currentStreak,
      bestStreak: Math.max(current.bestStreak, currentStreak),
      solvedPuzzleIds,
      assistedPuzzleIds,
      lastPlayedAt: timestamp,
    };
  }

  return {
    ...current,
    failedAttempts: current.failedAttempts + 1,
    currentStreak: 0,
    solvedPuzzleIds,
    assistedPuzzleIds,
    lastPlayedAt: timestamp,
  };
}

const stringArray = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];

export function emptyOpeningProgress(courseId: string): OpeningProgress {
  return {
    courseId,
    bookmarked: false,
    completedLineIds: [],
    drilledLineIds: [],
    masteredQuizQuestionIds: [],
  };
}

/** Fill defaults for Opening Course progress read back from browser storage. */
export function normalizeOpeningProgress(raw: unknown, courseId?: string): OpeningProgress | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  const input = raw as Record<string, unknown>;
  const id = typeof input.courseId === 'string' ? input.courseId : courseId;
  if (!id) {
    return null;
  }
  return {
    courseId: id,
    bookmarked: input.bookmarked === true,
    completedLineIds: stringArray(input.completedLineIds),
    drilledLineIds: stringArray(input.drilledLineIds),
    masteredQuizQuestionIds: [...new Set(stringArray(input.masteredQuizQuestionIds))],
    ...(typeof input.lastStudiedAt === 'string' ? { lastStudiedAt: input.lastStudiedAt } : {}),
  };
}

export function emptyCheckmateProgress(patternId: string): CheckmateProgress {
  return {
    patternId,
    bookmarked: false,
    learned: false,
    drilledExerciseIds: [],
  };
}

/** Fill defaults for Checkmate Pattern progress read back from browser storage. */
export function normalizeCheckmateProgress(
  raw: unknown,
  patternId?: string,
): CheckmateProgress | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  const input = raw as Record<string, unknown>;
  const id = typeof input.patternId === 'string' ? input.patternId : patternId;
  if (!id) {
    return null;
  }
  return {
    patternId: id,
    bookmarked: input.bookmarked === true,
    learned: input.learned === true,
    drilledExerciseIds: [...new Set(stringArray(input.drilledExerciseIds))],
    ...(typeof input.lastStudiedAt === 'string' ? { lastStudiedAt: input.lastStudiedAt } : {}),
  };
}

/** Rebuild one stored move from its known fields; `null` when a required field is invalid. */
function normalizeEvaluatedMove(value: unknown): EvaluatedMove | null {
  if (!value || typeof value !== 'object') return null;
  const { ply, san, uci, fen, evalCp, mateIn, bestMoveUci, bestMoveSan, cpLoss, ...input } =
    value as Record<string, unknown>;
  const classification = MOVE_CLASSIFICATIONS.find((known) => known === input.classification);
  if (
    typeof ply !== 'number' ||
    !Number.isInteger(ply) ||
    typeof san !== 'string' ||
    typeof uci !== 'string' ||
    typeof fen !== 'string' ||
    !classification ||
    // A mate score stores `evalCp: null`; a centipawn score stores `mateIn: null`.
    !(evalCp === null || (typeof evalCp === 'number' && Number.isFinite(evalCp))) ||
    !(mateIn === null || (typeof mateIn === 'number' && Number.isInteger(mateIn)))
  ) {
    return null;
  }
  return {
    ply,
    san,
    uci,
    fen,
    classification,
    evalCp,
    mateIn,
    ...(typeof bestMoveUci === 'string' && bestMoveUci ? { bestMoveUci } : {}),
    ...(typeof bestMoveSan === 'string' && bestMoveSan ? { bestMoveSan } : {}),
    ...(typeof cpLoss === 'number' && Number.isFinite(cpLoss) ? { cpLoss } : {}),
  };
}

const GAME_SOURCES: readonly GameSource[] = ['pgn', 'fen', 'manual', 'chesscom', 'lichess'];

/**
 * Fill defaults for a saved Game Review read back from browser storage. Only known fields are kept;
 * an invalid optional field is omitted.
 */
export function normalizeGameReviewRecord(raw: unknown): GameReviewRecord | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  const input = raw as Record<string, unknown>;
  if (typeof input.id !== 'string') {
    return null;
  }
  const timestamp = typeof input.updatedAt === 'string' ? input.updatedAt : '';
  const {
    opening,
    result,
    whitePlayer,
    blackPlayer,
    whiteAvatarUrl,
    blackAvatarUrl,
    whiteAccuracy,
    blackAccuracy,
  } = input;
  const source = GAME_SOURCES.find((known) => known === input.source);
  return {
    id: input.id,
    title: typeof input.title === 'string' ? input.title : 'Untitled game',
    pgn: typeof input.pgn === 'string' ? input.pgn : '',
    createdAt: typeof input.createdAt === 'string' ? input.createdAt : timestamp,
    updatedAt: timestamp,
    moves: Array.isArray(input.moves)
      ? input.moves.map(normalizeEvaluatedMove).filter((move) => move !== null)
      : [],
    retryCompletedPlies: Array.isArray(input.retryCompletedPlies)
      ? input.retryCompletedPlies.filter((ply): ply is number => Number.isInteger(ply))
      : [],
    ...(typeof opening === 'string' ? { opening } : {}),
    ...(typeof result === 'string' ? { result } : {}),
    ...(source ? { source } : {}),
    ...(typeof whitePlayer === 'string' ? { whitePlayer } : {}),
    ...(typeof blackPlayer === 'string' ? { blackPlayer } : {}),
    ...(isTrustedChesscomAvatarUrl(whiteAvatarUrl) ? { whiteAvatarUrl } : {}),
    ...(isTrustedChesscomAvatarUrl(blackAvatarUrl) ? { blackAvatarUrl } : {}),
    ...(typeof whiteAccuracy === 'number' && Number.isFinite(whiteAccuracy)
      ? { whiteAccuracy }
      : {}),
    ...(typeof blackAccuracy === 'number' && Number.isFinite(blackAccuracy)
      ? { blackAccuracy }
      : {}),
  };
}

/** `record` with the Retry Drill positions solved in `existing` added, sorted and unique. */
export function mergeRetryCompletedPlies(
  record: GameReviewRecord,
  existing: GameReviewRecord,
): GameReviewRecord {
  const plies = new Set([...existing.retryCompletedPlies, ...record.retryCompletedPlies]);
  return { ...record, retryCompletedPlies: [...plies].sort((a, b) => a - b) };
}

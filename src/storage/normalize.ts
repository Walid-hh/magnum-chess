import {
  DEFAULT_PUZZLE_STATS,
  type CheckmateProgress,
  type GameReviewRecord,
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

/** Fill defaults for a saved Game Review read back from browser storage. */
export function normalizeGameReviewRecord(raw: unknown): GameReviewRecord | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  const input = raw as Partial<GameReviewRecord> & Record<string, unknown>;
  if (typeof input.id !== 'string') {
    return null;
  }
  const timestamp = typeof input.updatedAt === 'string' ? input.updatedAt : '';
  // Keep player fields out of the spread so invalid values are omitted rather than carried through.
  const { whitePlayer, blackPlayer, whiteAvatarUrl, blackAvatarUrl, ...stored } = input;
  return {
    ...stored,
    ...(typeof whitePlayer === 'string' ? { whitePlayer } : {}),
    ...(typeof blackPlayer === 'string' ? { blackPlayer } : {}),
    ...(isTrustedChesscomAvatarUrl(whiteAvatarUrl) ? { whiteAvatarUrl } : {}),
    ...(isTrustedChesscomAvatarUrl(blackAvatarUrl) ? { blackAvatarUrl } : {}),
    id: input.id,
    title: typeof input.title === 'string' ? input.title : 'Untitled game',
    pgn: typeof input.pgn === 'string' ? input.pgn : '',
    createdAt: typeof input.createdAt === 'string' ? input.createdAt : timestamp,
    updatedAt: timestamp,
    moves: Array.isArray(input.moves) ? input.moves : [],
    retryCompletedPlies: Array.isArray(input.retryCompletedPlies)
      ? input.retryCompletedPlies.filter((ply): ply is number => Number.isInteger(ply))
      : [],
  };
}

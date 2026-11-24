import {
  DEFAULT_PUZZLE_STATS,
  DEFAULT_USER_PREFERENCES,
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
    theme: input.theme === 'light' || input.theme === 'dark' ? input.theme : DEFAULT_USER_PREFERENCES.theme,
    showCoordinates:
      typeof input.showCoordinates === 'boolean'
        ? input.showCoordinates
        : DEFAULT_USER_PREFERENCES.showCoordinates,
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

import { getBotProfile, type BotProfile } from '../bots';
import { CHECKMATE_MANIFEST, type CheckmatePatternMeta } from '../checkmates/manifest';
import type {
  CheckmateProgress,
  GameReviewRecord,
  OpeningProgress,
  PuzzleStats,
  Side,
  SkillLevel,
} from '../domain';
// Manifests only: the full catalogs would put every Line and position in the landing bundle.
import { OPENING_MANIFEST, type OpeningCourseMeta } from '../openings/manifest';
import type { PuzzlePack } from '../puzzles/catalog';
import { PUZZLE_MANIFEST } from '../puzzles/manifest';
import type { PuzzleTheme } from '../puzzles/types';
import { extractRetryDrillMoments, type RetryDrillSide } from '../review';
import type { StorageRepository } from '../storage';

/** Line progress of one Opening Course, counted against the Lines the course actually ships. */
export interface CourseProgressSummary {
  courseId: string;
  name: string;
  side: Side;
  skillLevel: SkillLevel;
  totalLines: number;
  learnedLines: number;
  drilledLines: number;
  bookmarked: boolean;
  lastStudiedAt?: string;
}

export interface OpeningCoursesSummary {
  totalCourses: number;
  totalLines: number;
  learnedLines: number;
  drilledLines: number;
  /** Bookmarked Opening Courses, in Opening Catalog order. */
  bookmarked: CourseProgressSummary[];
  /** Courses with at least one Line learned or drilled but not every Line drilled, most recently studied first. */
  inProgress: CourseProgressSummary[];
}

/** Progress on one Checkmate Pattern, counted against the exercises the pattern actually ships. */
export interface CheckmatePatternProgressSummary {
  patternId: string;
  name: string;
  skillLevel: SkillLevel;
  totalDrills: number;
  completedDrills: number;
  learned: boolean;
  /** Every Drill Mode exercise of the pattern is solved. */
  drilled: boolean;
  bookmarked: boolean;
  lastStudiedAt?: string;
}

export interface CheckmatePatternsSummary {
  totalPatterns: number;
  learnedPatterns: number;
  drilledPatterns: number;
  completedDrills: number;
  totalDrills: number;
  /** Bookmarked Checkmate Patterns, in Checkmate Catalog order. */
  bookmarked: CheckmatePatternProgressSummary[];
  /** Patterns learned or partly drilled but not fully drilled, most recently studied first. */
  inProgress: CheckmatePatternProgressSummary[];
}

export interface PuzzleQuickLaunch {
  id: string;
  label: string;
  pack: PuzzlePack;
  theme: PuzzleTheme | 'all';
  /** Puzzles available under this filter. */
  count: number;
}

export interface PuzzlesSummary {
  solvedClean: number;
  solvedAssisted: number;
  totalSolved: number;
  /** Solved (clean or assisted) plus failed attempts. */
  attempted: number;
  /** Clean solves / attempted, 0–1; `null` before the first attempt. */
  accuracy: number | null;
  currentStreak: number;
  bestStreak: number;
  quickLaunches: PuzzleQuickLaunch[];
}

export interface RecentGameReviewSummary {
  id: string;
  title: string;
  opening?: string;
  /** Accuracy percentages (0–100) when the Game Review computed them. */
  whiteAccuracy?: number;
  blackAccuracy?: number;
  inaccuracies: number;
  mistakes: number;
  misses: number;
  blunders: number;
  /** Retry Drill positions not yet solved. */
  retryRemaining: number;
  /** Side(s) to start a Retry Drill for, or `null` when nothing is left to retry. */
  retrySide: RetryDrillSide | null;
  updatedAt: string;
}

export interface TrainingHubProgress {
  openings: OpeningCoursesSummary;
  checkmates: CheckmatePatternsSummary;
  puzzles: PuzzlesSummary;
  recentReviews: RecentGameReviewSummary[];
  bots: BotProfile[];
}

export interface TrainingHubProgressInput {
  openingProgress: readonly OpeningProgress[];
  checkmateProgress: readonly CheckmateProgress[];
  puzzleStats: PuzzleStats;
  reviews: readonly GameReviewRecord[];
}

/** How many recent Game Reviews the Training Hub lists. */
export const RECENT_REVIEW_LIMIT = 3;

/** Quick-launch Bots: one per Skill Level, weakest first. */
export const QUICK_LAUNCH_BOT_IDS: readonly string[] = ['casual-cal', 'club-clara', 'expert-elena'];

/** Featured Puzzle themes offered as quick launches next to the Mixed and Classics packs. */
export const FEATURED_PUZZLE_THEMES: readonly PuzzleTheme[] = PUZZLE_MANIFEST.featuredThemes.map(
  ({ theme }) => theme,
);

function summarizeOpeningCourses(
  progress: readonly OpeningProgress[],
  catalog: readonly OpeningCourseMeta[],
): OpeningCoursesSummary {
  const byId = new Map(progress.map((item) => [item.courseId, item]));
  const courses = catalog.map((course): CourseProgressSummary => {
    const item = byId.get(course.id);
    const learned = new Set(item?.completedLineIds);
    const drilled = new Set(item?.drilledLineIds);
    return {
      courseId: course.id,
      name: course.name,
      side: course.side,
      skillLevel: course.skillLevel,
      totalLines: course.lineIds.length,
      learnedLines: course.lineIds.filter((id) => learned.has(id)).length,
      drilledLines: course.lineIds.filter((id) => drilled.has(id)).length,
      bookmarked: item?.bookmarked ?? false,
      ...(item?.lastStudiedAt ? { lastStudiedAt: item.lastStudiedAt } : {}),
    };
  });

  const sum = (pick: (c: CourseProgressSummary) => number) =>
    courses.reduce((total, course) => total + pick(course), 0);

  return {
    totalCourses: courses.length,
    totalLines: sum((c) => c.totalLines),
    learnedLines: sum((c) => c.learnedLines),
    drilledLines: sum((c) => c.drilledLines),
    bookmarked: courses.filter((c) => c.bookmarked),
    inProgress: courses
      .filter((c) => (c.learnedLines > 0 || c.drilledLines > 0) && c.drilledLines < c.totalLines)
      .sort((a, b) => (b.lastStudiedAt ?? '').localeCompare(a.lastStudiedAt ?? '')),
  };
}

function summarizeCheckmatePatterns(
  progress: readonly CheckmateProgress[],
  catalog: readonly CheckmatePatternMeta[],
): CheckmatePatternsSummary {
  const byId = new Map(progress.map((item) => [item.patternId, item]));
  const patterns = catalog.map((pattern): CheckmatePatternProgressSummary => {
    const item = byId.get(pattern.id);
    const solved = new Set(item?.drilledExerciseIds);
    const completedDrills = pattern.exerciseIds.filter((id) => solved.has(id)).length;
    return {
      patternId: pattern.id,
      name: pattern.name,
      skillLevel: pattern.skillLevel,
      totalDrills: pattern.exerciseIds.length,
      completedDrills,
      learned: item?.learned ?? false,
      drilled: pattern.exerciseIds.length > 0 && completedDrills === pattern.exerciseIds.length,
      bookmarked: item?.bookmarked ?? false,
      ...(item?.lastStudiedAt ? { lastStudiedAt: item.lastStudiedAt } : {}),
    };
  });

  return {
    totalPatterns: patterns.length,
    learnedPatterns: patterns.filter((p) => p.learned).length,
    drilledPatterns: patterns.filter((p) => p.drilled).length,
    completedDrills: patterns.reduce((total, p) => total + p.completedDrills, 0),
    totalDrills: patterns.reduce((total, p) => total + p.totalDrills, 0),
    bookmarked: patterns.filter((p) => p.bookmarked),
    inProgress: patterns
      .filter((p) => (p.learned || p.completedDrills > 0) && !p.drilled)
      .sort((a, b) => (b.lastStudiedAt ?? '').localeCompare(a.lastStudiedAt ?? '')),
  };
}

function summarizePuzzles(stats: PuzzleStats): PuzzlesSummary {
  const totalSolved = stats.solvedClean + stats.solvedAssisted;
  const attempted = totalSolved + stats.failedAttempts;
  const launch = (
    id: string,
    label: string,
    pack: PuzzlePack,
    theme: PuzzleTheme | 'all',
    count: number,
  ) => ({ id, label, pack, theme, count });
  return {
    solvedClean: stats.solvedClean,
    solvedAssisted: stats.solvedAssisted,
    totalSolved,
    attempted,
    accuracy: attempted > 0 ? stats.solvedClean / attempted : null,
    currentStreak: stats.currentStreak,
    bestStreak: stats.bestStreak,
    quickLaunches: [
      launch('mixed', 'Mixed', 'mixed', 'all', PUZZLE_MANIFEST.totalCount),
      launch('classics', 'Classics', 'classics', 'all', PUZZLE_MANIFEST.classicsCount),
      ...PUZZLE_MANIFEST.featuredThemes.map(({ theme, label, count }) =>
        launch(theme, label, 'mixed', theme, count),
      ),
    ],
  };
}

function summarizeReview(review: GameReviewRecord): RecentGameReviewSummary {
  const count = (classification: string) =>
    review.moves.filter((move) => move.classification === classification).length;
  const remaining = extractRetryDrillMoments(review, 'both', 'remaining');
  const sides = new Set(remaining.map((m) => m.side));
  return {
    id: review.id,
    title: review.title,
    ...(review.opening ? { opening: review.opening } : {}),
    ...(review.whiteAccuracy !== undefined ? { whiteAccuracy: review.whiteAccuracy } : {}),
    ...(review.blackAccuracy !== undefined ? { blackAccuracy: review.blackAccuracy } : {}),
    inaccuracies: count('Inaccuracy'),
    mistakes: count('Mistake'),
    misses: count('Miss'),
    blunders: count('Blunder'),
    retryRemaining: remaining.length,
    retrySide:
      sides.size === 2
        ? 'both'
        : sides.has('white')
          ? 'white'
          : sides.has('black')
            ? 'black'
            : null,
    updatedAt: review.updatedAt,
  };
}

/** Pure aggregation of stored local progress into the Training Hub cards. */
export function summarizeTrainingHubProgress(
  input: TrainingHubProgressInput,
  catalog: readonly OpeningCourseMeta[] = OPENING_MANIFEST,
  checkmates: readonly CheckmatePatternMeta[] = CHECKMATE_MANIFEST,
): TrainingHubProgress {
  return {
    openings: summarizeOpeningCourses(input.openingProgress, catalog),
    checkmates: summarizeCheckmatePatterns(input.checkmateProgress, checkmates),
    puzzles: summarizePuzzles(input.puzzleStats),
    recentReviews: [...input.reviews]
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .slice(0, RECENT_REVIEW_LIMIT)
      .map(summarizeReview),
    bots: QUICK_LAUNCH_BOT_IDS.map(getBotProfile).filter((bot): bot is BotProfile => !!bot),
  };
}

/** Loads local progress from storage and summarizes it for the Training Hub. */
export async function loadTrainingHubProgress(
  storage: StorageRepository,
): Promise<TrainingHubProgress> {
  const [openingProgress, checkmateProgress, puzzleStats, reviews] = await Promise.all([
    storage.listOpeningProgress(),
    storage.listCheckmateProgress(),
    storage.getPuzzleStats(),
    storage.listGameReviews(),
  ]);
  return summarizeTrainingHubProgress({
    openingProgress,
    checkmateProgress,
    puzzleStats,
    reviews,
  });
}

import { getBotProfile, type BotProfile } from '../bots';
import type { GameReviewRecord, OpeningProgress, PuzzleStats, Side, SkillLevel } from '../domain';
import { openingCatalog, type OpeningCatalog } from '../openings';
import { filterPuzzles, PUZZLE_THEME_INFO, type PuzzlePack, type PuzzleTheme } from '../puzzles';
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
  puzzles: PuzzlesSummary;
  recentReviews: RecentGameReviewSummary[];
  bots: BotProfile[];
}

export interface TrainingHubProgressInput {
  openingProgress: readonly OpeningProgress[];
  puzzleStats: PuzzleStats;
  reviews: readonly GameReviewRecord[];
}

/** How many recent Game Reviews the Training Hub lists. */
export const RECENT_REVIEW_LIMIT = 3;

/** Quick-launch Bots: one per Skill Level, weakest first. */
export const QUICK_LAUNCH_BOT_IDS: readonly string[] = ['casual-cal', 'club-clara', 'expert-elena'];

/** Featured Puzzle themes offered as quick launches next to the Mixed and Classics packs. */
export const FEATURED_PUZZLE_THEMES: readonly PuzzleTheme[] = ['fork', 'pin', 'backRankMate'];

function summarizeOpeningCourses(
  progress: readonly OpeningProgress[],
  catalog: OpeningCatalog,
): OpeningCoursesSummary {
  const byId = new Map(progress.map((item) => [item.courseId, item]));
  const courses = catalog.list().map((course): CourseProgressSummary => {
    const item = byId.get(course.id);
    const learned = new Set(item?.completedLineIds);
    const drilled = new Set(item?.drilledLineIds);
    return {
      courseId: course.id,
      name: course.name,
      side: course.side,
      skillLevel: course.skillLevel,
      totalLines: course.lines.length,
      learnedLines: course.lines.filter((line) => learned.has(line.id)).length,
      drilledLines: course.lines.filter((line) => drilled.has(line.id)).length,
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

function summarizePuzzles(stats: PuzzleStats): PuzzlesSummary {
  const totalSolved = stats.solvedClean + stats.solvedAssisted;
  const attempted = totalSolved + stats.failedAttempts;
  const launch = (id: string, label: string, pack: PuzzlePack, theme: PuzzleTheme | 'all') => ({
    id,
    label,
    pack,
    theme,
    count: filterPuzzles({ pack, theme, skillLevel: 'all' }).length,
  });
  return {
    solvedClean: stats.solvedClean,
    solvedAssisted: stats.solvedAssisted,
    totalSolved,
    attempted,
    accuracy: attempted > 0 ? stats.solvedClean / attempted : null,
    currentStreak: stats.currentStreak,
    bestStreak: stats.bestStreak,
    quickLaunches: [
      launch('mixed', 'Mixed', 'mixed', 'all'),
      launch('classics', 'Classics', 'classics', 'all'),
      ...FEATURED_PUZZLE_THEMES.map((theme) =>
        launch(theme, PUZZLE_THEME_INFO[theme].label, 'mixed', theme),
      ),
    ],
  };
}

function summarizeReview(review: GameReviewRecord): RecentGameReviewSummary {
  const count = (classification: string) =>
    review.moves.filter((move) => move.classification === classification).length;
  const solved = new Set(review.retryCompletedPlies);
  const remaining = extractRetryDrillMoments(review, 'both').filter((m) => !solved.has(m.ply));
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

/** Pure aggregation of stored local progress into the four Training Hub cards. */
export function summarizeTrainingHubProgress(
  input: TrainingHubProgressInput,
  catalog: OpeningCatalog = openingCatalog,
): TrainingHubProgress {
  return {
    openings: summarizeOpeningCourses(input.openingProgress, catalog),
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
  const [openingProgress, puzzleStats, reviews] = await Promise.all([
    storage.listOpeningProgress(),
    storage.getPuzzleStats(),
    storage.listGameReviews(),
  ]);
  return summarizeTrainingHubProgress({ openingProgress, puzzleStats, reviews });
}

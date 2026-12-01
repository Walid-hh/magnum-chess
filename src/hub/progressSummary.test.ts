import { describe, expect, it } from 'vitest';
import { checkmateCatalog } from '../checkmates';
import { DEFAULT_PUZZLE_STATS } from '../domain';
import { openingCatalog } from '../openings';
import { ALL_PUZZLES, CLASSIC_PUZZLES } from '../puzzles';
import { extractRetryDrillMoments, type RetryDrillMoment } from '../review';
import { createMemoryStorage } from '../storage';
import { blackMistakesReview } from '../test/fixtures/gameReviews';
import { loadTrainingHubProgress } from './progressSummary';

describe('Training Hub progress summary', () => {
  it('credits every current Opening Course Line and reports matching catalog metadata', async () => {
    const courses = openingCatalog.list();
    const storage = createMemoryStorage({
      openingProgress: courses.map((course) => ({
        courseId: course.id,
        bookmarked: true,
        completedLineIds: course.lines.map(({ id }) => id),
        drilledLineIds: course.lines.map(({ id }) => id),
        masteredQuizQuestionIds: [],
      })),
    });

    const { openings } = await loadTrainingHubProgress(storage);

    expect(openings.totalCourses).toBe(courses.length);
    expect(openings.totalLines).toBe(courses.flatMap(({ lines }) => lines).length);
    expect(openings.bookmarked).toMatchObject(
      courses.map(({ id, name, side, skillLevel, lines }) => ({
        courseId: id,
        name,
        side,
        skillLevel,
        totalLines: lines.length,
        learnedLines: lines.length,
        drilledLines: lines.length,
      })),
    );
  });

  it('credits every current Checkmate Pattern drill and reports matching catalog metadata', async () => {
    const patterns = checkmateCatalog.list();
    const storage = createMemoryStorage({
      checkmateProgress: patterns.map((pattern) => ({
        patternId: pattern.id,
        bookmarked: true,
        learned: true,
        drilledExerciseIds: pattern.drill.map(({ id }) => id),
      })),
    });

    const { checkmates } = await loadTrainingHubProgress(storage);

    expect(checkmates.totalPatterns).toBe(patterns.length);
    expect(checkmates.totalDrills).toBe(patterns.flatMap(({ drill }) => drill).length);
    expect(checkmates.bookmarked).toMatchObject(
      patterns.map(({ id, name, skillLevel, drill }) => ({
        patternId: id,
        name,
        skillLevel,
        totalDrills: drill.length,
        completedDrills: drill.length,
      })),
    );
  });

  it('reports the full catalog counts for the Puzzle quick launches', async () => {
    const { puzzles } = await loadTrainingHubProgress(createMemoryStorage());

    expect(puzzles.quickLaunches).toEqual([
      { id: 'mixed', label: 'Mixed', pack: 'mixed', theme: 'all', count: ALL_PUZZLES.length },
      {
        id: 'classics',
        label: 'Classics',
        pack: 'classics',
        theme: 'all',
        count: CLASSIC_PUZZLES.length,
      },
      ...(
        [
          ['fork', 'Fork'],
          ['pin', 'Pin'],
          ['backRankMate', 'Back-Rank Mate'],
        ] as const
      ).map(([theme, label]) => ({
        id: theme,
        label,
        pack: 'mixed',
        theme,
        count: ALL_PUZZLES.filter((puzzle) => puzzle.themes.includes(theme)).length,
      })),
    ]);
  });

  it('starts a first-time visitor with zero progress, no Puzzle accuracy, and Bots at every Skill Level', async () => {
    const progress = await loadTrainingHubProgress(createMemoryStorage());

    expect(progress.openings).toMatchObject({
      totalCourses: 16,
      learnedLines: 0,
      drilledLines: 0,
      bookmarked: [],
      inProgress: [],
    });
    expect(progress.puzzles).toMatchObject({ totalSolved: 0, attempted: 0, accuracy: null });
    expect(progress.recentReviews).toEqual([]);
    expect(progress.bots.map((bot) => bot.skillLevel)).toEqual([
      'Beginner',
      'Intermediate',
      'Advanced',
    ]);
  });

  it('counts learned and drilled Lines per Opening Course and lists bookmarked and in-progress courses', async () => {
    const storage = createMemoryStorage({
      openingProgress: [
        {
          courseId: 'italian-game',
          bookmarked: true,
          // A Line id no longer in the course must not count.
          completedLineIds: ['giuoco-piano-c3-d4', 'retired-line'],
          drilledLineIds: ['giuoco-piano-c3-d4'],
          masteredQuizQuestionIds: [],
          lastStudiedAt: '2026-03-01T00:00:00.000Z',
        },
        {
          courseId: 'evans-gambit',
          bookmarked: false,
          completedLineIds: ['lasker-defence'],
          drilledLineIds: [],
          masteredQuizQuestionIds: [],
          lastStudiedAt: '2026-04-01T00:00:00.000Z',
        },
        {
          // Every Line drilled: finished, so not in progress.
          courseId: 'danish-gambit',
          bookmarked: true,
          completedLineIds: [],
          drilledLineIds: ['full-gambit-bb4', 'schlechter-defence', 'declined-3-d5'],
          masteredQuizQuestionIds: [],
        },
      ],
    });

    const { openings } = await loadTrainingHubProgress(storage);

    expect(openings.learnedLines).toBe(2);
    expect(openings.drilledLines).toBe(4);
    expect(openings.bookmarked.map((c) => c.courseId).sort()).toEqual([
      'danish-gambit',
      'italian-game',
    ]);
    expect(
      openings.inProgress.map(({ courseId, learnedLines, drilledLines, totalLines }) => ({
        courseId,
        learnedLines,
        drilledLines,
        totalLines,
      })),
    ).toEqual([
      { courseId: 'evans-gambit', learnedLines: 1, drilledLines: 0, totalLines: 4 },
      { courseId: 'italian-game', learnedLines: 1, drilledLines: 1, totalLines: 3 },
    ]);
  });

  it('counts learned Checkmate Patterns and current Drill completions without crediting retired exercises', async () => {
    const pattern = checkmateCatalog.get('back-rank-mate')!;
    const mastered = checkmateCatalog.get('scholars-mate')!;
    const storage = createMemoryStorage({
      checkmateProgress: [
        {
          patternId: pattern.id,
          bookmarked: true,
          learned: true,
          drilledExerciseIds: [pattern.drill[0]!.id, 'retired-exercise'],
          lastStudiedAt: '2026-11-25T10:00:00.000Z',
        },
        {
          patternId: mastered.id,
          bookmarked: false,
          learned: false,
          drilledExerciseIds: mastered.drill.map(({ id }) => id),
          lastStudiedAt: '2026-11-26T10:00:00.000Z',
        },
      ],
    });

    const { checkmates } = await loadTrainingHubProgress(storage);

    expect(checkmates).toMatchObject({
      totalPatterns: 22,
      learnedPatterns: 1,
      drilledPatterns: 1,
      completedDrills: 1 + mastered.drill.length,
    });
    expect(checkmates.bookmarked.map(({ patternId }) => patternId)).toEqual([pattern.id]);
    expect(checkmates.inProgress.map(({ patternId }) => patternId)).toEqual([pattern.id]);
  });

  it('derives Puzzle accuracy from clean solves over all attempts', async () => {
    const storage = createMemoryStorage({
      puzzleStats: {
        ...DEFAULT_PUZZLE_STATS,
        solvedClean: 6,
        solvedAssisted: 2,
        failedAttempts: 2,
        currentStreak: 3,
        bestStreak: 5,
      },
    });

    const { puzzles } = await loadTrainingHubProgress(storage);

    expect(puzzles).toMatchObject({
      solvedClean: 6,
      solvedAssisted: 2,
      totalSolved: 8,
      attempted: 10,
      accuracy: 0.6,
      currentStreak: 3,
      bestStreak: 5,
    });
  });

  it('lists the newest Game Reviews first with their unsolved Retry Drill positions', async () => {
    const partiallySolved = blackMistakesReview({
      id: 'half-retried',
      updatedAt: '2026-01-04T00:00:00.000Z',
      retryCompletedPlies: [2],
    });
    const storage = createMemoryStorage({
      gameReviews: [
        blackMistakesReview({ id: 'oldest', updatedAt: '2026-01-01T00:00:00.000Z' }),
        partiallySolved,
        blackMistakesReview({
          id: 'fully-retried',
          updatedAt: '2026-01-03T00:00:00.000Z',
          retryCompletedPlies: [2, 4],
        }),
        blackMistakesReview({ id: 'fresh', updatedAt: '2026-01-02T00:00:00.000Z' }),
      ],
    });

    const { recentReviews } = await loadTrainingHubProgress(storage);

    expect(
      recentReviews.map(({ id, retryRemaining, retrySide }) => ({ id, retryRemaining, retrySide })),
    ).toEqual([
      { id: 'half-retried', retryRemaining: 1, retrySide: 'black' },
      { id: 'fully-retried', retryRemaining: 0, retrySide: null },
      { id: 'fresh', retryRemaining: 2, retrySide: 'black' },
    ]);
    expect(recentReviews[0]).toMatchObject({ mistakes: 1, blunders: 1, inaccuracies: 0 });

    const extractQueue: (
      review: typeof partiallySolved,
      side: 'black',
      mode: 'remaining',
    ) => RetryDrillMoment[] = extractRetryDrillMoments;
    expect(extractQueue(partiallySolved, 'black', 'remaining')).toHaveLength(
      recentReviews[0]!.retryRemaining,
    );
  });
});

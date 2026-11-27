import { describe, expect, it } from 'vitest';
import { STARTING_FEN } from '../domain';
import { createMemoryStorage } from '../storage';
import { modelGameMoves, step } from './authoring';
import { createOpeningCatalog, openingCatalog } from './catalog';
import { markLineLearned, toggleCourseBookmark } from './progress';
import {
  createOpeningSession,
  getSessionView,
  goToPly,
  IllegalOpeningMoveError,
  isLineCompleted,
  navigateSession,
  replayOpeningMoves,
} from './session';
import type { OpeningCourse } from './types';

const AFTER_E4 = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';
const AFTER_E4_E5 = 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2';

const fixtureCourse: OpeningCourse = {
  id: 'fixture',
  name: 'Fixture Opening',
  side: 'white',
  skillLevel: 'Beginner',
  eco: 'C20',
  tagline: '',
  plan: { summary: '', strategicGoals: [], pawnStructure: '', keyIdeas: [] },
  lines: [
    {
      id: 'king-pawn',
      name: 'King pawn',
      summary: '',
      moves: [
        step('e4', 'Claims the centre.', 'e2e4 f1c4:b', 'd5'),
        step('e5', 'Mirrors.'),
        step('Nf3', 'Hits e5.', 'f3e5:r'),
      ],
    },
  ],
  modelGame: {
    title: 'Fixture game',
    white: 'A',
    black: 'B',
    year: 2000,
    event: 'Test',
    result: '1-0',
    summary: '',
    moves: modelGameMoves('1.e4 e5 2.Qh5', { '2.': 'Early queen.' }),
  },
};

describe('OpeningSession (Learn Mode)', () => {
  it('steps through a Line exposing FEN, explanation, arrows, highlights and last move', () => {
    let session = createOpeningSession(fixtureCourse);
    expect(getSessionView(session)).toMatchObject({
      fen: STARTING_FEN,
      san: null,
      explanation: null,
      arrows: [],
      isAtStart: true,
    });

    session = navigateSession(session, 'next');
    expect(getSessionView(session)).toMatchObject({
      fen: AFTER_E4,
      ply: 1,
      moveLabel: '1.',
      san: 'e4',
      explanation: 'Claims the centre.',
      arrows: [
        { orig: 'e2', dest: 'e4', brush: 'green' },
        { orig: 'f1', dest: 'c4', brush: 'blue' },
      ],
      highlights: [{ square: 'd5', brush: 'yellow' }],
      lastMove: ['e2', 'e4'],
      pgn: '1. e4',
    });

    session = navigateSession(session, 'next');
    expect(getSessionView(session)).toMatchObject({
      fen: AFTER_E4_E5,
      moveLabel: '1…',
      arrows: [],
      highlights: [],
    });
  });

  it('clamps navigation to the Line and marks it complete only on the final move', () => {
    let session = createOpeningSession(fixtureCourse);
    expect(navigateSession(session, 'prev').ply).toBe(0);

    session = goToPly(session, 2);
    expect(isLineCompleted(session)).toBe(false);

    session = navigateSession(session, 'end');
    expect(session.ply).toBe(3);
    expect(isLineCompleted(session)).toBe(true);
    expect(getSessionView(session)).toMatchObject({ isAtEnd: true, pgn: '1. e4 e5 2. Nf3' });
    expect(navigateSession(session, 'next').ply).toBe(3);

    expect(getSessionView(navigateSession(session, 'start')).fen).toBe(STARTING_FEN);
  });

  it('plays the Model Game using its comments, and never counts it as a learned Line', () => {
    const session = navigateSession(
      createOpeningSession(fixtureCourse, { kind: 'model-game' }),
      'end',
    );
    expect(getSessionView(session)).toMatchObject({ san: 'Qh5', explanation: 'Early queen.' });
    expect(getSessionView(goToPly(session, 2)).explanation).toBeNull();
    expect(isLineCompleted(session)).toBe(false);
  });

  it('rejects an illegal move with the offending ply', () => {
    let caught: unknown;
    try {
      replayOpeningMoves([{ san: 'e4' }, { san: 'e4' }]);
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(IllegalOpeningMoveError);
    expect((caught as IllegalOpeningMoveError).plyIndex).toBe(1);
  });

  it('fails fast when a Model Game annotation does not match a move', () => {
    expect(() => modelGameMoves('1.e4 e5', { '2.': 'No such move' })).toThrow(/2\./);
  });
});

describe('Opening Catalog', () => {
  it.each([
    {
      filter: { side: 'white', skillLevel: 'Advanced', bookmarkedOnly: false },
      expected: ['ruy-lopez', 'catalan'],
    },
    {
      filter: { side: 'black', skillLevel: 'Advanced', bookmarkedOnly: false },
      expected: ['sicilian-dragon', 'sicilian-najdorf'],
    },
    {
      filter: { side: 'all', skillLevel: 'all', bookmarkedOnly: true },
      expected: ['danish-gambit'],
    },
  ] as const)('filters by side, Skill Level and bookmarks: $expected', ({ filter, expected }) => {
    const result = openingCatalog.filter(filter, new Set(['danish-gambit']));
    expect(result.map((course) => course.id)).toEqual(expected);
  });

  it('refuses duplicate Opening Course ids across groups', () => {
    expect(() => createOpeningCatalog([fixtureCourse], [fixtureCourse])).toThrow(/fixture/);
  });
});

describe('Opening Course progress persistence', () => {
  it('toggles a bookmark without losing learned Lines', async () => {
    const storage = createMemoryStorage({
      openingProgress: [
        {
          courseId: 'italian-game',
          bookmarked: false,
          completedLineIds: ['a'],
          drilledLineIds: ['a'],
          masteredQuizQuestionIds: [],
        },
      ],
    });

    await toggleCourseBookmark(storage, 'italian-game');
    expect(await storage.getOpeningProgress('italian-game')).toMatchObject({
      bookmarked: true,
      completedLineIds: ['a'],
      drilledLineIds: ['a'],
    });

    await toggleCourseBookmark(storage, 'italian-game');
    expect((await storage.getOpeningProgress('italian-game'))?.bookmarked).toBe(false);
  });

  it('records a learned Line once and keeps the bookmark', async () => {
    const storage = createMemoryStorage();
    await toggleCourseBookmark(storage, 'catalan');
    await markLineLearned(storage, 'catalan', 'open-catalan');
    await markLineLearned(storage, 'catalan', 'open-catalan');

    expect(await storage.getOpeningProgress('catalan')).toMatchObject({
      bookmarked: true,
      completedLineIds: ['open-catalan'],
    });
  });
});

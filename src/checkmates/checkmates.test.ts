import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import {
  buildWalkthroughTimeline,
  CHECKMATE_CATEGORIES,
  CHECKMATE_CATEGORY_LABELS,
  checkmateCatalog,
  DEFAULT_CHECKMATE_FILTER,
  defineCheckmatePattern,
} from '.';

const ENDGAME_CATEGORY = 'endgame-checkmates';
const NEW_ENDGAME_LEVELS = {
  'queen-and-king-mate': 'Beginner',
  'rook-and-king-mate': 'Intermediate',
  'two-bishops-mate': 'Intermediate',
  'bishop-and-knight-mate': 'Intermediate',
};
const LIVE_START = 'k7/8/2K5/2Q5/8/8/8/8 w - - 0 1';

describe('Checkmate Catalog', () => {
  it('intersects category, Skill Level, and Bookmarked filters', () => {
    const bookmarked = new Set(['back-rank-mate', 'scholars-mate', 'arabian-mate']);
    const results = checkmateCatalog.filter(
      {
        ...DEFAULT_CHECKMATE_FILTER,
        category: 'back-rank-and-corner',
        skillLevel: 'Beginner',
        bookmarkedOnly: true,
      },
      bookmarked,
    );

    expect(results.map(({ id }) => id)).toEqual(['back-rank-mate']);
  });

  it('registers 22 Checkmate Patterns with unique IDs across five categories', () => {
    const patterns = checkmateCatalog.list();
    expect(patterns).toHaveLength(22);
    expect(new Set(patterns.map(({ id }) => id)).size).toBe(22);
    expect(new Set(patterns.map(({ category }) => category))).toEqual(
      new Set(CHECKMATE_CATEGORIES),
    );
    expect(CHECKMATE_CATEGORIES).toHaveLength(5);
    expect(CHECKMATE_CATEGORIES).toContain(ENDGAME_CATEGORY);
    expect(CHECKMATE_CATEGORY_LABELS).toHaveProperty(ENDGAME_CATEGORY, 'Endgame Checkmates');
  });

  it('filters Endgame Checkmates with their intended Skill Levels', () => {
    const results = checkmateCatalog.filter(
      {
        ...DEFAULT_CHECKMATE_FILTER,
        category: ENDGAME_CATEGORY as Parameters<typeof checkmateCatalog.filter>[0]['category'],
      },
      new Set(),
    );

    expect(results).toHaveLength(5);
    expect(Object.fromEntries(results.map(({ id, skillLevel }) => [id, skillLevel]))).toEqual({
      'ladder-mate': 'Beginner',
      ...NEW_ENDGAME_LEVELS,
    });
  });

  it('moves Ladder Mate out of Back-Rank & Corner while preserving its scripted drills', () => {
    const backRank = checkmateCatalog.filter(
      { ...DEFAULT_CHECKMATE_FILTER, category: 'back-rank-and-corner' },
      new Set(),
    );
    expect(backRank.map(({ id }) => id)).not.toContain('ladder-mate');

    const drill = checkmateCatalog.get('ladder-mate')!.drill;
    expect(drill.map((exercise) => ({ mode: 'scripted', ...exercise }))).toMatchObject([
      {
        id: 'ladder-last-rung',
        mode: 'scripted',
        startFen: '4k3/1R6/8/8/8/8/R7/6K1 w - - 0 1',
        side: 'white',
        solution: ['Ra8#'],
      },
      {
        id: 'ladder-queen-and-rook',
        mode: 'scripted',
        startFen: '8/k7/p6R/8/8/8/6KQ/8 w - - 0 1',
        side: 'white',
        solution: ['Qc7+', 'Ka8', 'Rh8#'],
      },
      {
        id: 'ladder-three-rungs',
        mode: 'scripted',
        startFen: '8/8/3k4/8/4Q3/2R5/8/3K4 w - - 0 1',
        side: 'white',
        solution: ['Rc6+', 'Kd7', 'Qe6+', 'Kd8', 'Rc8#'],
      },
    ]);
  });

  it.each(Object.keys(NEW_ENDGAME_LEVELS))(
    'ships reference notes and one scripted plus two live drills for %s',
    (id) => {
      const pattern = checkmateCatalog.get(id);
      expect(pattern, id).toBeDefined();
      expect(pattern!.modelGame).toBeUndefined();
      const { howItWorks, whyItWorks, defense, checklist } = pattern!.explanation;
      for (const note of [howItWorks, whyItWorks, defense]) {
        expect(note.trim()).not.toBe('');
      }
      expect(checklist?.some((item) => item.trim().length > 0)).toBe(true);

      const exercises = pattern!.drill.map((exercise) => ({ mode: 'scripted', ...exercise }));
      expect(exercises.map(({ mode }) => mode).sort()).toEqual(['live', 'live', 'scripted']);
      for (const exercise of exercises.filter(({ mode }) => mode === 'live')) {
        expect(exercise).toMatchObject({
          conceptHint: expect.stringMatching(/\S/),
        });
      }
    },
  );

  it('teaches Bishop & Knight Mate from a wrong-color corner over at least 14 moves', () => {
    const pattern = checkmateCatalog.get('bishop-and-knight-mate');
    expect(pattern).toBeDefined();
    const { startFen, moves } = pattern!.walkthrough;
    const board = new Chess(startFen);
    const attacker = pattern!.side === 'white' ? 'w' : 'b';
    const [defenderKing] = board.findPiece({ type: 'k', color: attacker === 'w' ? 'b' : 'w' });
    const [bishop] = board.findPiece({ type: 'b', color: attacker });

    expect(['a1', 'a8', 'h1', 'h8']).toContain(defenderKing);
    expect(bishop).toBeDefined();
    expect(board.squareColor(defenderKing!)).not.toBe(board.squareColor(bishop!));
    expect(moves.length).toBeGreaterThanOrEqual(27);
  });

  it('builds a Learn Mode timeline that reaches checkmate only after the mating move', () => {
    const pattern = checkmateCatalog.get('scholars-mate')!;
    const { positions } = buildWalkthroughTimeline(pattern);

    expect(positions.at(-2)).toMatchObject({ isCheckmate: false });
    expect(positions.at(-1)).toMatchObject({
      san: 'Qxf7#',
      isCheckmate: true,
    });
  });

  it('ships legal thumbnails and mating lines, with playable starts for live drills', () => {
    for (const pattern of checkmateCatalog.list()) {
      expect(new Chess(pattern.thumbnail.fen).isCheckmate(), `${pattern.id} thumbnail`).toBe(true);
      verifyMate(
        pattern.id,
        'walkthrough',
        pattern.walkthrough.startFen,
        pattern.walkthrough.moves.map(({ san }) => san),
      );
      if (pattern.modelGame) {
        verifyMate(
          pattern.id,
          'Model Game',
          pattern.modelGame.startFen,
          pattern.modelGame.moves.map(({ san }) => san),
        );
      }
      expect(pattern.drill.length, `${pattern.id} exercise count`).toBeGreaterThanOrEqual(2);
      expect(pattern.drill.length, `${pattern.id} exercise count`).toBeLessThanOrEqual(3);
      for (const exercise of pattern.drill) {
        if ('mode' in exercise && exercise.mode === 'live') {
          const start = new Chess(exercise.startFen);
          expect(start.turn(), exercise.id).toBe(exercise.side === 'white' ? 'w' : 'b');
          expect(start.isGameOver(), exercise.id).toBe(false);
          continue;
        }
        verifyMate(pattern.id, exercise.id, exercise.startFen, exercise.solution);
      }
    }
  });
});

describe('Live Drill Mode authoring', () => {
  function authorLiveExercise(startFen: string) {
    const pattern = checkmateCatalog.get('back-rank-mate')!;
    return defineCheckmatePattern({
      ...pattern,
      drill: [
        {
          id: 'live-queen',
          title: 'Finish with the queen',
          instructions: 'Checkmate the defending king.',
          mode: 'live',
          startFen,
          side: 'white',
          conceptHint: 'Use your king to guard the queen.',
        },
      ],
    } as unknown as Parameters<typeof defineCheckmatePattern>[0]);
  }

  it('accepts a playable live exercise without a scripted solution', () => {
    expect(authorLiveExercise(LIVE_START).drill.map(({ id }) => id)).toEqual(['live-queen']);
  });

  it('rejects a live start when only the defender has mating material', () => {
    expect(() => authorLiveExercise('7k/8/8/8/8/8/5q2/K7 w - - 0 1')).toThrow(
      /white lacks sufficient mating material/,
    );
  });

  it.each([
    ['the wrong side to move', 'k7/8/2K5/2Q5/8/8/8/8 b - - 0 1'],
    ['stalemate', '8/8/8/3b4/8/2q5/1Rk5/K7 w - - 0 1'],
    ['checkmate', '7R/8/8/8/8/2k5/1q6/K7 w - - 1 1'],
    ['an impossible castling right', '4k3/8/8/8/8/8/8/3QK3 w K - 0 1'],
    ['insufficient material', 'k7/8/2K5/8/8/8/8/8 w - - 0 1'],
  ])('rejects a live start with %s', (_reason, fen) => {
    const author = () => authorLiveExercise(fen);
    expect(author).toThrow(Error);
    expect(author).not.toThrow(TypeError);
  });
});

function verifyMate(id: string, line: string, fen: string | undefined, moves: readonly string[]) {
  const board = new Chess(fen);
  expect(moves.length, `${id} ${line} starts before mate`).toBeGreaterThan(0);
  for (const san of moves) {
    expect(board.move(san, { strict: true }).san, `${id} ${line}: ${san}`).toBe(san);
  }
  expect(board.isCheckmate(), `${id} ${line} final position`).toBe(true);
}

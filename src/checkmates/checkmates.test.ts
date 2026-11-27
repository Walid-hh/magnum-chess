import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { buildWalkthroughTimeline, checkmateCatalog, DEFAULT_CHECKMATE_FILTER } from '.';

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

  it('registers all 18 Checkmate Patterns with unique IDs', () => {
    const patterns = checkmateCatalog.list();
    expect(patterns).toHaveLength(18);
    expect(new Set(patterns.map(({ id }) => id)).size).toBe(18);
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

  it('ships legal thumbnails, walkthroughs, Model Games, and exercises ending in checkmate', () => {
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
        verifyMate(pattern.id, exercise.id, exercise.startFen, exercise.solution);
      }
    }
  });
});

function verifyMate(id: string, line: string, fen: string | undefined, moves: readonly string[]) {
  const board = new Chess(fen);
  expect(moves.length, `${id} ${line} starts before mate`).toBeGreaterThan(0);
  for (const san of moves) {
    expect(() => board.move(san, { strict: true }), `${id} ${line}: ${san}`).not.toThrow();
  }
  expect(board.isCheckmate(), `${id} ${line} final position`).toBe(true);
}

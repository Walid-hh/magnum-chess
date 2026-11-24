import { describe, expect, it } from 'vitest';
import { openingCatalog } from './catalog';
import { replayOpeningMoves } from './session';

describe('Opening Catalog courses', () => {
  it('ships the 16 curated Opening Courses with their side and target Skill Level', () => {
    expect(
      openingCatalog.list().map((course) => [course.name, course.side, course.skillLevel]),
    ).toEqual([
      ['Italian Game', 'white', 'Beginner'],
      ['London System', 'white', 'Beginner'],
      ['Vienna Gambit', 'white', 'Intermediate'],
      ['Evans Gambit', 'white', 'Intermediate'],
      ['Danish Gambit', 'white', 'Intermediate'],
      ['Queen’s Gambit', 'white', 'Intermediate'],
      ['Ruy Lopez', 'white', 'Advanced'],
      ['Catalan', 'white', 'Advanced'],
      ['Caro-Kann Defense', 'black', 'Beginner'],
      ['Queen’s Gambit Declined', 'black', 'Beginner'],
      ['Scandinavian Defense', 'black', 'Beginner'],
      ['French Defense', 'black', 'Intermediate'],
      ['Sicilian Defense', 'black', 'Intermediate'],
      ['King’s Indian Defense', 'black', 'Intermediate'],
      ['Sicilian Dragon', 'black', 'Advanced'],
      ['Sicilian Najdorf', 'black', 'Advanced'],
    ]);
  });

  describe.each(openingCatalog.list().map((course) => [course.name, course] as const))(
    '%s',
    (_name, course) => {
      it('has 3–5 uniquely named Lines, each explaining every move', () => {
        expect(course.lines.length).toBeGreaterThanOrEqual(3);
        expect(course.lines.length).toBeLessThanOrEqual(5);
        expect(new Set(course.lines.map((line) => line.id)).size).toBe(course.lines.length);
        for (const line of course.lines) {
          expect(line.moves.every((move) => move.explanation.trim().length > 0)).toBe(true);
        }
      });

      it.each([
        ...course.lines.map((line) => [`Line "${line.name}"`, line.moves] as const),
        [`Model Game "${course.modelGame.title}"`, course.modelGame.moves] as const,
      ])('every move of %s is legal and written in canonical SAN', (_label, moves) => {
        const played = replayOpeningMoves(moves);
        expect(played.map((ply) => ply.san)).toEqual(moves.map((move) => move.san));
      });
    },
  );
});

import { Chess, validateFen } from 'chess.js';
import { SKILL_LEVELS } from '../domain';
import { ALL_PUZZLES, CLASSIC_PUZZLES, LICHESS_PUZZLES } from './catalog';
import type { PuzzleTheme } from './types';

const MATE_THEMES: PuzzleTheme[] = [
  'mateIn1',
  'mateIn2',
  'mateIn3',
  'backRankMate',
  'smotheredMate',
];

describe('static Puzzle dataset', () => {
  it('ships 500+ Lichess Puzzles and a 15–25 Classic Puzzles pack with unique ids, every theme and Skill Level', () => {
    expect(LICHESS_PUZZLES.length).toBeGreaterThanOrEqual(500);
    expect(CLASSIC_PUZZLES.length).toBeGreaterThanOrEqual(15);
    expect(CLASSIC_PUZZLES.length).toBeLessThanOrEqual(25);
    expect(new Set(ALL_PUZZLES.map((p) => p.id)).size).toBe(ALL_PUZZLES.length);

    const required: PuzzleTheme[] = [
      'fork',
      'pin',
      'skewer',
      'discoveredAttack',
      'mateIn1',
      'mateIn2',
      'mateIn3',
      'backRankMate',
      'sacrifice',
      'deflection',
      'endgame',
    ];
    for (const level of SKILL_LEVELS) {
      const atLevel = LICHESS_PUZZLES.filter((p) => p.skillLevel === level);
      for (const theme of required) {
        expect(
          atLevel.some((p) => p.themes.includes(theme)),
          `${level} ${theme}`,
        ).toBe(true);
      }
    }
  });

  it('has a valid FEN and a fully legal UCI solution line for every Puzzle', () => {
    const problems: string[] = [];
    for (const puzzle of ALL_PUZZLES) {
      if (!validateFen(puzzle.fen).ok) {
        problems.push(`${puzzle.id}: invalid FEN`);
        continue;
      }
      // Setup move + player/opponent pairs: the line always ends on the player's move.
      if (puzzle.moves.length < 2 || puzzle.moves.length % 2 !== 0) {
        problems.push(`${puzzle.id}: line must end on the player's move`);
      }
      if (puzzle.themes.length === 0) problems.push(`${puzzle.id}: no theme`);
      const chess = new Chess(puzzle.fen);
      try {
        for (const uci of puzzle.moves) {
          if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci)) throw new Error(`bad UCI ${uci}`);
          chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
        }
      } catch (error) {
        problems.push(`${puzzle.id}: ${(error as Error).message}`);
        continue;
      }
      if (puzzle.themes.some((t) => MATE_THEMES.includes(t)) && !chess.isCheckmate()) {
        problems.push(`${puzzle.id}: mate theme but line does not end in checkmate`);
      }
    }
    expect(problems).toEqual([]);
  });
});

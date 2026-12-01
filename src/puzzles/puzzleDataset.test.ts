import { Chess, validateFen, type Color } from 'chess.js';
import { SKILL_LEVELS } from '../domain';
import { ALL_PUZZLES, CLASSIC_PUZZLES, LICHESS_PUZZLES } from './catalog';
import type { Puzzle, PuzzleTheme } from './types';

const MATE_THEMES: PuzzleTheme[] = [
  'mateIn1',
  'mateIn2',
  'mateIn3',
  'backRankMate',
  'smotheredMate',
];

function claimedMateLengths(puzzle: Puzzle): Set<number> {
  const claims = [...puzzle.themes, puzzle.classic?.title, puzzle.classic?.annotation];
  return new Set(
    claims.flatMap((claim) =>
      Array.from((claim ?? '').matchAll(/\bmate\s*in\s*(\d+)\b/gi), (match) => Number(match[1])),
    ),
  );
}

function canForceMate(chess: Chess, attacker: Color, plies: number): boolean {
  const attacking = chess.turn() === attacker;
  if (chess.isCheckmate()) return !attacking;
  if (
    plies === 0 ||
    chess.isDrawByFiftyMoves() ||
    chess.isThreefoldRepetition() ||
    chess.isInsufficientMaterial()
  ) {
    return false;
  }

  if (plies === 1) return attacking && chess.moves().some((san) => san.endsWith('#'));

  const moves = chess.moves({ verbose: true });
  if (moves.length === 0) return false; // Stalemate.

  // Try checks first to find forcing continuations quickly, while still considering quiet moves.
  if (attacking) moves.sort((a, b) => Number(b.san.endsWith('+')) - Number(a.san.endsWith('+')));
  for (const move of moves) {
    chess.move(move);
    const mates = canForceMate(chess, attacker, plies - 1);
    chess.undo();
    if (attacking ? mates : !mates) return attacking;
  }
  return !attacking;
}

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

  it('proves the authored first move forces mate against every legal defense in numbered Mate Puzzles', () => {
    const escapes: string[] = [];
    for (const puzzle of ALL_PUZZLES) {
      const lengths = claimedMateLengths(puzzle);
      if (lengths.size === 0) continue;

      const chess = new Chess(puzzle.fen);
      for (const uci of puzzle.moves.slice(0, 2)) {
        chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
      }
      const attacker = chess.turn() === 'w' ? 'b' : 'w';
      for (const length of lengths) {
        if (!canForceMate(chess, attacker, 2 * length - 2)) {
          escapes.push(`${puzzle.id}: the defender can escape Mate in ${length}`);
        }
      }
    }
    expect(escapes).toEqual([]);
  });

  it("advertises Légal's Mate as a mating trap", () => {
    // After 5.Nxe5 Black can play 5...Qe7 instead of taking the queen.
    const puzzle = CLASSIC_PUZZLES.find(({ id }) => id === 'classic-legals-mate')!;
    expect.soft([...claimedMateLengths(puzzle)]).toEqual([]);
    expect.soft(puzzle.classic?.annotation).toMatch(/\btrap\b|\bif Black\b|\bif the bishop\b/i);
  });
});

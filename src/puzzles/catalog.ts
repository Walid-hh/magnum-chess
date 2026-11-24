import type { SkillLevel } from '../domain';
import { CLASSIC_PUZZLES } from './data/classicPuzzles';
import { LICHESS_PUZZLE_ROWS } from './data/lichessPuzzles';
import { PUZZLE_THEMES, type LichessPuzzleRow, type Puzzle, type PuzzleTheme } from './types';

/** Skill Level bands by Lichess puzzle rating. */
export function skillLevelForRating(rating: number): SkillLevel {
  if (rating < 1300) return 'Beginner';
  if (rating < 1900) return 'Intermediate';
  return 'Advanced';
}

function isPuzzleTheme(value: string): value is PuzzleTheme {
  return (PUZZLE_THEMES as readonly string[]).includes(value);
}

export function puzzleFromLichessRow([id, fen, moves, rating, themes]: LichessPuzzleRow): Puzzle {
  return {
    id,
    fen,
    moves: moves.split(' '),
    rating,
    skillLevel: skillLevelForRating(rating),
    themes: themes.split(' ').filter(isPuzzleTheme),
  };
}

export const LICHESS_PUZZLES: readonly Puzzle[] = LICHESS_PUZZLE_ROWS.map(puzzleFromLichessRow);

export { CLASSIC_PUZZLES };

export const ALL_PUZZLES: readonly Puzzle[] = [...LICHESS_PUZZLES, ...CLASSIC_PUZZLES];

export type PuzzlePack = 'mixed' | 'classics';

export interface PuzzleFilter {
  pack: PuzzlePack;
  theme: PuzzleTheme | 'all';
  skillLevel: SkillLevel | 'all';
}

export const MIXED_FILTER: PuzzleFilter = { pack: 'mixed', theme: 'all', skillLevel: 'all' };

export function filterPuzzles(
  filter: PuzzleFilter,
  puzzles: readonly Puzzle[] = ALL_PUZZLES,
): Puzzle[] {
  return puzzles.filter(
    (puzzle) =>
      (filter.pack === 'mixed' || puzzle.classic !== undefined) &&
      (filter.theme === 'all' || puzzle.themes.includes(filter.theme)) &&
      (filter.skillLevel === 'all' || puzzle.skillLevel === filter.skillLevel),
  );
}

/**
 * Picks the next Puzzle from a pool, preferring ones not yet solved and never
 * repeating the current one unless it is the only choice.
 */
export function pickNextPuzzle(
  pool: readonly Puzzle[],
  options: { currentId?: string; solvedIds?: readonly string[]; random?: () => number } = {},
): Puzzle | null {
  const { currentId, solvedIds = [], random = Math.random } = options;
  const others = pool.filter((puzzle) => puzzle.id !== currentId);
  const fresh = others.filter((puzzle) => !solvedIds.includes(puzzle.id));
  const candidates = fresh.length > 0 ? fresh : others.length > 0 ? others : [...pool];
  if (candidates.length === 0) return null;
  return candidates[Math.floor(random() * candidates.length)] ?? candidates[0] ?? null;
}

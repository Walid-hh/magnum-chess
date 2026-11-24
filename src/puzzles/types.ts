import type { SkillLevel } from '../domain';

/** Tactical themes carried by the bundled Puzzles (Lichess theme keys). */
export const PUZZLE_THEMES = [
  'mateIn1',
  'mateIn2',
  'mateIn3',
  'backRankMate',
  'smotheredMate',
  'fork',
  'pin',
  'skewer',
  'discoveredAttack',
  'doubleCheck',
  'deflection',
  'attraction',
  'clearance',
  'interference',
  'xRayAttack',
  'hangingPiece',
  'trappedPiece',
  'sacrifice',
  'quietMove',
  'promotion',
  'endgame',
] as const;

export type PuzzleTheme = (typeof PUZZLE_THEMES)[number];

/**
 * Compact Lichess-format row: id, FEN before the opponent's setup move,
 * space-separated UCI moves (setup move first), rating, space-separated themes.
 */
export type LichessPuzzleRow = readonly [
  id: string,
  fen: string,
  moves: string,
  rating: number,
  themes: string,
];

export interface ClassicPuzzleInfo {
  title: string;
  event: string;
  annotation: string;
}

export interface Puzzle {
  id: string;
  /** Position before the opponent's setup move (Lichess format). */
  fen: string;
  /** UCI moves; index 0 is the opponent's setup move, then player/opponent alternate. */
  moves: string[];
  rating: number;
  skillLevel: SkillLevel;
  themes: PuzzleTheme[];
  /** Present only on Puzzles from the featured Classic Puzzles pack. */
  classic?: ClassicPuzzleInfo;
}

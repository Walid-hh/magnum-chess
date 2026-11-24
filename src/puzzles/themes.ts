import type { PuzzleTheme } from './types';

interface ThemeInfo {
  label: string;
  /** Tier 1 Hint Ladder cue: names the idea, never the piece or square. */
  concept: string;
}

export const PUZZLE_THEME_INFO: Record<PuzzleTheme, ThemeInfo> = {
  mateIn1: { label: 'Mate in 1', concept: 'There is a checkmate right now. Look at every check.' },
  mateIn2: {
    label: 'Mate in 2',
    concept: 'Checkmate arrives in two moves. Start with the most forcing move.',
  },
  mateIn3: {
    label: 'Mate in 3',
    concept: 'A forced mating net exists. Keep giving checks and take away flight squares.',
  },
  backRankMate: {
    label: 'Back-Rank Mate',
    concept: 'The king is boxed in by its own pawns. Its back rank is weak.',
  },
  smotheredMate: {
    label: 'Smothered Mate',
    concept: 'The king is surrounded by its own pieces. Only one piece type can reach it.',
  },
  fork: { label: 'Fork', concept: 'One move can attack two targets at once.' },
  pin: {
    label: 'Pin',
    concept: 'A piece cannot move without exposing something more valuable behind it.',
  },
  skewer: {
    label: 'Skewer',
    concept: 'Attack a valuable piece so that the piece behind it falls when it steps aside.',
  },
  discoveredAttack: {
    label: 'Discovered Attack',
    concept: 'Moving one piece can unmask an attack from another piece behind it.',
  },
  doubleCheck: {
    label: 'Double Check',
    concept: 'Two pieces can give check at once. The king will have to move.',
  },
  deflection: {
    label: 'Deflection',
    concept: 'A defender is overloaded. Lure it away from the square it guards.',
  },
  attraction: {
    label: 'Attraction',
    concept: 'Drag an enemy piece, often the king, onto a fatal square.',
  },
  clearance: {
    label: 'Clearance',
    concept: 'One of your own pieces is in the way. Clear the line or square with tempo.',
  },
  interference: {
    label: 'Interference',
    concept: 'Cut the line between an enemy piece and what it defends.',
  },
  xRayAttack: {
    label: 'X-Ray Attack',
    concept: 'A long-range piece works through another piece on the same line.',
  },
  hangingPiece: {
    label: 'Hanging Piece',
    concept: 'Something is undefended. Count attackers and defenders.',
  },
  trappedPiece: {
    label: 'Trapped Piece',
    concept: 'An enemy piece has no safe squares left. Go after it.',
  },
  sacrifice: {
    label: 'Sacrifice',
    concept: 'Giving up material opens the way. Look past the initial loss.',
  },
  quietMove: {
    label: 'Quiet Move',
    concept:
      'The key move is not a check or capture. Find the move that creates an unstoppable threat.',
  },
  promotion: {
    label: 'Promotion',
    concept: 'A pawn is close to queening. Clear its path or pick the right promotion.',
  },
  endgame: {
    label: 'Endgame',
    concept: 'With few pieces left, king activity and passed pawns decide.',
  },
};

/** The theme used for the Tier 1 concept cue: the first match in PUZZLE_THEME_INFO's order. */
export function getPrimaryTheme(themes: readonly PuzzleTheme[]): PuzzleTheme | null {
  const order = Object.keys(PUZZLE_THEME_INFO) as PuzzleTheme[];
  return order.find((theme) => themes.includes(theme)) ?? null;
}

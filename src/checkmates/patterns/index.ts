import type { CheckmatePattern } from '../types';
import { BACK_RANK_AND_CORNER_EXTRA_PATTERNS } from './backRankAndCorner';
import { ENDGAME_CHECKMATE_PATTERNS } from './endgameCheckmates';
import { KING_ATTACK_AND_SACRIFICIAL_EXTRA_PATTERNS } from './kingAttackAndSacrificial';
import { OPENING_TRAPS_EXTRA_PATTERNS } from './openingTraps';
import { PIECE_COORDINATION_EXTRA_PATTERNS } from './pieceCoordination';
import { STARTER_CHECKMATE_PATTERNS } from './starter';

/** Catalog display order, grouped by category. */
const CATALOG_ORDER = [
  // Back-Rank & Corner
  'back-rank-mate',
  'arabian-mate',
  'anastasias-mate',
  'blind-swine-mate',
  // Piece Coordination
  'epaulette-mate',
  'dovetail-mate',
  'swallows-tail-mate',
  'hook-mate',
  'bodens-mate',
  // King-Attack & Sacrificial
  'smothered-mate',
  'opera-mate',
  'damianos-mate',
  'lollis-mate',
  'grecos-mate',
  // Opening Traps
  'fools-mate',
  'scholars-mate',
  'legals-mate',
  // Endgame Checkmates
  'ladder-mate',
  'queen-and-king-mate',
  'rook-and-king-mate',
  'two-bishops-mate',
  'bishop-and-knight-mate',
] as const;

const authored = new Map(
  [
    ...STARTER_CHECKMATE_PATTERNS,
    ...BACK_RANK_AND_CORNER_EXTRA_PATTERNS,
    ...PIECE_COORDINATION_EXTRA_PATTERNS,
    ...KING_ATTACK_AND_SACRIFICIAL_EXTRA_PATTERNS,
    ...OPENING_TRAPS_EXTRA_PATTERNS,
    ...ENDGAME_CHECKMATE_PATTERNS,
  ].map((pattern) => [pattern.id, pattern]),
);

/** Every shipped Checkmate Pattern, in Catalog order. */
export const CHECKMATE_PATTERNS: readonly CheckmatePattern[] = CATALOG_ORDER.map((id) => {
  const pattern = authored.get(id);
  if (!pattern) {
    throw new Error(`Missing Checkmate Pattern "${id}"`);
  }
  return pattern;
});

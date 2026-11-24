import type { EngineScore } from './types';
import type { SideToMove } from './uci';

/**
 * Resolve the sign of a mate score. A `mate 0` score means the side to move is checkmated,
 * so the winner is the other side. Returns +1 when White mates, -1 when Black mates.
 */
function mateWinnerSign(
  score: Extract<EngineScore, { type: 'mate' }>,
  sideToMove: SideToMove,
): 1 | -1 {
  if (score.value === 0) {
    return sideToMove === 'w' ? -1 : 1;
  }
  return score.value > 0 ? 1 : -1;
}

/**
 * White's share of the Evaluation Bar in percent (0–100). Centipawns go through the
 * logistic win-probability curve so the bar moves a lot near equality and saturates
 * in winning positions; mate scores pin the bar to the mating side.
 */
export function whiteBarPercent(score: EngineScore, sideToMove: SideToMove): number {
  if (score.type === 'mate') {
    return mateWinnerSign(score, sideToMove) > 0 ? 100 : 0;
  }
  const winChance = 2 / (1 + Math.exp(-0.00368208 * score.value)) - 1;
  return Math.min(100, Math.max(0, 50 + 50 * winChance));
}

/** Short label for a White-perspective score: `+0.35`, `-1.20`, `M3`, `-M2`, or `#` result when mated. */
export function formatScore(score: EngineScore, sideToMove: SideToMove): string {
  if (score.type === 'mate') {
    if (score.value === 0) {
      return sideToMove === 'w' ? '0-1' : '1-0';
    }
    return score.value > 0 ? `M${score.value}` : `-M${Math.abs(score.value)}`;
  }
  const pawns = score.value / 100;
  if (score.value === 0) {
    return '0.00';
  }
  return `${pawns > 0 ? '+' : '-'}${Math.abs(pawns).toFixed(2)}`;
}

/** Accessible description of a score, e.g. "White is better by 0.35 pawns" or "Black mates in 2". */
export function describeScore(score: EngineScore, sideToMove: SideToMove): string {
  if (score.type === 'mate') {
    if (score.value === 0) {
      return sideToMove === 'w' ? 'White is checkmated' : 'Black is checkmated';
    }
    return `${score.value > 0 ? 'White' : 'Black'} mates in ${Math.abs(score.value)}`;
  }
  const pawns = Math.abs(score.value / 100).toFixed(2);
  if (score.value === 0) {
    return 'The position is equal';
  }
  return `${score.value > 0 ? 'White' : 'Black'} is better by ${pawns} pawns`;
}

import { Chess, type Square } from 'chess.js';
import { MOVE_CLASSIFICATIONS, type MoveClassification, type Side } from '../domain';
import { sideToMoveFromFen, whiteBarPercent, type EngineScore, type SideToMove } from '../engine';

/**
 * Upper bounds (inclusive) of expected-points loss for each Move Classification band. Expected
 * points are the mover's win probability (0–1) from the logistic eval curve; the loss is the drop
 * between the engine's best move and the move played. Above `mistake` a move is a Blunder.
 */
export const EXPECTED_POINTS_THRESHOLDS = {
  best: 0.02,
  good: 0.05,
  inaccuracy: 0.1,
  mistake: 0.2,
} as const;

/** A Brilliant sacrifice must leave the mover at least this close to equal (expected points). */
export const BRILLIANT_MIN_EXPECTED_POINTS = 0.45;
/** A Miss must still leave the mover at least this many expected points; below it the move is a plain error. */
export const MISS_MIN_EXPECTED_POINTS = 0.35;
/** Net material (pawns) the opponent must be able to win for a move to count as a sacrifice. */
export const SACRIFICE_MIN_MATERIAL = 2;

const PIECE_VALUES: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

export interface PlyInput {
  /** Position before the move. */
  fenBefore: string;
  /** Position after the move. */
  fenAfter: string;
  /** Move played, in UCI. */
  uci: string;
  /** Engine evaluation of `fenBefore` (best play), White's perspective. */
  bestScore: EngineScore;
  /** Engine's best move in `fenBefore`, in UCI. */
  bestUci?: string;
  /** Engine evaluation of `fenAfter`, White's perspective. */
  scoreAfter: EngineScore;
}

export interface PreviousPly {
  fenBefore: string;
  uci: string;
  classification: MoveClassification;
}

export interface ClassifyContext {
  /** The move follows ECO opening theory and every earlier move did too. */
  isBook: boolean;
  /** The opponent's immediately preceding move, when there is one. */
  previous?: PreviousPly;
}

export interface ClassifiedPly {
  classification: MoveClassification;
  /** Mover's expected points (0–1) with best play before the move. */
  expectedBefore: number;
  /** Mover's expected points (0–1) after the move played. */
  expectedAfter: number;
  /** `expectedBefore - expectedAfter`, never negative. */
  expectedPointsLoss: number;
  /** Centipawn loss from the mover's perspective (mate scores count as ±1000). */
  cpLoss: number;
}

/** Mover's expected points (0–1) for a White-perspective score in a position with `sideToMove`. */
export function expectedPoints(
  score: EngineScore,
  sideToMove: SideToMove,
  mover: SideToMove,
): number {
  const white = whiteBarPercent(score, sideToMove) / 100;
  return mover === 'w' ? white : 1 - white;
}

/** Centipawn view of a White-perspective score, with mates clamped to ±1000. */
export function scoreToCp(score: EngineScore, sideToMove: SideToMove): number {
  if (score.type === 'cp') return score.value;
  if (score.value === 0) return sideToMove === 'w' ? -1000 : 1000;
  return score.value > 0 ? 1000 : -1000;
}

/** Move Classification band for an expected-points loss (no Book/Brilliant/Miss context). */
export function classifyByExpectedPointsLoss(loss: number): MoveClassification {
  if (loss <= EXPECTED_POINTS_THRESHOLDS.best) return 'Best';
  if (loss <= EXPECTED_POINTS_THRESHOLDS.good) return 'Good';
  if (loss <= EXPECTED_POINTS_THRESHOLDS.inaccuracy) return 'Inaccuracy';
  if (loss <= EXPECTED_POINTS_THRESHOLDS.mistake) return 'Mistake';
  return 'Blunder';
}

function pieceOn(fen: string, square: string): { type: string; color: string } | null {
  try {
    return new Chess(fen).get(square as Square) ?? null;
  } catch {
    return null;
  }
}

/** True when `uci` captures on the square where the opponent's previous move just captured. */
function isRecapture(fenBefore: string, uci: string, previous?: PreviousPly): boolean {
  if (!previous) return false;
  const previousTo = previous.uci.slice(2, 4);
  const previousCaptured = pieceOn(previous.fenBefore, previousTo) !== null;
  return (
    previousCaptured && uci.slice(2, 4) === previousTo && pieceOn(fenBefore, previousTo) !== null
  );
}

/**
 * Most material (in pawns) the side to move in `chess` can win with one capture, using a
 * one-recapture exchange estimate: it wins the target and loses the capturer when the other side
 * can take back. Pawn captures are ignored.
 */
function bestCaptureGain(chess: Chess): number {
  let worst = 0;
  for (const reply of chess.moves({ verbose: true })) {
    if (!reply.captured || reply.captured === 'p') continue;
    const targetValue = PIECE_VALUES[reply.captured] ?? 0;
    chess.move({ from: reply.from, to: reply.to, promotion: reply.promotion });
    const canRecapture = chess.moves({ verbose: true }).some((m) => m.to === reply.to);
    chess.undo();
    const net = targetValue - (canRecapture ? (PIECE_VALUES[reply.piece] ?? 0) : 0);
    worst = Math.max(worst, net);
  }
  return worst;
}

/** What the opponent could already win in `fenBefore` if it were their move. */
function exposureBefore(fenBefore: string): number {
  const fields = fenBefore.trim().split(/\s+/);
  fields[1] = fields[1] === 'w' ? 'b' : 'w';
  fields[3] = '-';
  try {
    return bestCaptureGain(new Chess(fields.join(' ')));
  } catch {
    return 0;
  }
}

/**
 * Material (in pawns) the opponent can win right after the move by capturing one of the mover's
 * pieces, net of what the move itself captured. Uses a one-recapture exchange estimate: the
 * opponent wins the target and loses the capturer when the mover can take back.
 */
export function sacrificedMaterial(fenBefore: string, uci: string, fenAfter: string): number {
  const captured = pieceOn(fenBefore, uci.slice(2, 4));
  const gainedByMove = captured ? (PIECE_VALUES[captured.type] ?? 0) : 0;

  let chess: Chess;
  try {
    chess = new Chess(fenAfter);
  } catch {
    return 0;
  }
  return bestCaptureGain(chess) - gainedByMove;
}

/**
 * True when the move itself offers material: the opponent can win at least
 * `SACRIFICE_MIN_MATERIAL` net, and more than it could already win before the move (so leaving an
 * already-hanging piece en prise is not a sacrifice).
 */
function isSacrifice(fenBefore: string, uci: string, fenAfter: string): boolean {
  const sacrificed = sacrificedMaterial(fenBefore, uci, fenAfter);
  return sacrificed >= SACRIFICE_MIN_MATERIAL && sacrificed > exposureBefore(fenBefore);
}

/**
 * Assign a Move Classification to one ply.
 *
 * - `Book`: the move follows ECO opening theory.
 * - `Brilliant`: a near-best move (Best band) that sacrifices material — the opponent can win at
 *   least two pawns' worth net, more than it could already win before the move — while the mover stays at least roughly equal. Recaptures on the
 *   square the opponent just captured on are never Brilliant.
 * - `Miss`: after the opponent's Mistake or Blunder, the mover loses more than an Inaccuracy's
 *   worth of expected points (gives back the swing) without dropping into a losing position.
 * - Otherwise the expected-points loss band: `Best`, `Good`, `Inaccuracy`, `Mistake`, `Blunder`.
 */
export function classifyMove(ply: PlyInput, context: ClassifyContext): ClassifiedPly {
  const mover = sideToMoveFromFen(ply.fenBefore);
  const sideAfter = sideToMoveFromFen(ply.fenAfter);
  const expectedBefore = expectedPoints(ply.bestScore, mover, mover);
  const playedBest = ply.bestUci !== undefined && ply.bestUci === ply.uci;
  // Playing the engine's own move loses nothing; depth noise between two searches is not a loss.
  const expectedAfter = playedBest
    ? Math.max(expectedBefore, expectedPoints(ply.scoreAfter, sideAfter, mover))
    : expectedPoints(ply.scoreAfter, sideAfter, mover);
  const expectedPointsLoss = Math.max(0, expectedBefore - expectedAfter);

  const sign = mover === 'w' ? 1 : -1;
  const cpLoss = playedBest
    ? 0
    : Math.max(0, sign * (scoreToCp(ply.bestScore, mover) - scoreToCp(ply.scoreAfter, sideAfter)));

  const result = (classification: MoveClassification): ClassifiedPly => ({
    classification,
    expectedBefore,
    expectedAfter,
    expectedPointsLoss,
    cpLoss: Math.round(cpLoss),
  });

  if (context.isBook) return result('Book');

  const band = classifyByExpectedPointsLoss(expectedPointsLoss);

  if (
    band === 'Best' &&
    expectedAfter >= BRILLIANT_MIN_EXPECTED_POINTS &&
    !isRecapture(ply.fenBefore, ply.uci, context.previous) &&
    isSacrifice(ply.fenBefore, ply.uci, ply.fenAfter)
  ) {
    return result('Brilliant');
  }

  const opponentErred =
    context.previous?.classification === 'Mistake' ||
    context.previous?.classification === 'Blunder';
  if (
    opponentErred &&
    expectedPointsLoss > EXPECTED_POINTS_THRESHOLDS.inaccuracy &&
    expectedAfter >= MISS_MIN_EXPECTED_POINTS
  ) {
    return result('Miss');
  }

  return result(band);
}

/** Lichess-style per-move accuracy (0–100) from the mover's win-percentage drop. */
export function moveAccuracy(expectedPointsLoss: number): number {
  const winDrop = Math.max(0, expectedPointsLoss) * 100;
  const raw = 103.1668 * Math.exp(-0.04354 * winDrop) - 3.1669;
  return Math.min(100, Math.max(0, raw));
}

export interface AccuracyMove {
  classification: MoveClassification;
  expectedPointsLoss: number;
  side: Side;
}

/** Mean move accuracy for a side, rounded to one decimal; Book moves count as 100. Undefined without moves. */
export function sideAccuracy(moves: readonly AccuracyMove[], side: Side): number | undefined {
  const own = moves.filter((move) => move.side === side);
  if (own.length === 0) return undefined;
  const total = own.reduce(
    (sum, move) =>
      sum + (move.classification === 'Book' ? 100 : moveAccuracy(move.expectedPointsLoss)),
    0,
  );
  return Math.round((total / own.length) * 10) / 10;
}

export type ClassificationCounts = Record<MoveClassification, number>;

/** Per-Move-Classification counts for one side. */
export function countClassifications(
  moves: readonly { classification: MoveClassification; ply: number }[],
  side: Side,
): ClassificationCounts {
  const counts = Object.fromEntries(
    MOVE_CLASSIFICATIONS.map((c) => [c, 0]),
  ) as ClassificationCounts;
  for (const move of moves) {
    if (sideOfPly(move.ply) === side) counts[move.classification]++;
  }
  return counts;
}

/** Side that played the move leading to a position at `ply` (ply 1 = White's first move). */
export function sideOfPly(ply: number): Side {
  return (ply - 1) % 2 === 0 ? 'white' : 'black';
}

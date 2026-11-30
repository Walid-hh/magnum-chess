import { Chess, type Square } from 'chess.js';
import { MOVE_CLASSIFICATIONS, type MoveClassification, type Side } from '../domain';
import { sideToMoveFromFen, whiteBarPercent, type EngineScore, type SideToMove } from '../engine';

/**
 * Upper bounds (inclusive) of expected-points loss for each Move Classification band. Expected
 * points are the mover's win probability (0–1) from the logistic eval curve; the loss is the drop
 * between the engine's best move and the move played. Above `mistake` a move is a Blunder.
 */
export const EXPECTED_POINTS_THRESHOLDS = {
  best: 0.015,
  good: 0.04,
  inaccuracy: 0.085,
  mistake: 0.15,
} as const;

/**
 * Centipawn losses (inclusive) that floor a Move Classification. They catch large swings in
 * saturated positions, where the logistic curve barely moves.
 */
const CP_LOSS_FLOORS = { inaccuracy: 150, mistake: 250, blunder: 500 } as const;
/** Missing a forced mate and keeping fewer expected points than this (about +3.00) is a Blunder. */
const MISSED_MATE_MIN_EXPECTED_POINTS = 0.75;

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
  /**
   * Centipawn loss from the mover's perspective (mate scores count as ±1000). Zero when the mover
   * has a forced mate after the move, or was already being mated before it.
   */
  cpLoss: number;
  /** The move handed the opponent a forced mate they did not have before it. */
  allowedForcedMate: boolean;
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

/** Who a forced mate favours, from the mover's side; `null` for a non-mating score. */
function mateOutlook(
  score: EngineScore,
  sideToMove: SideToMove,
  mover: SideToMove,
): 'for' | 'against' | null {
  if (score.type !== 'mate') return null;
  return expectedPoints(score, sideToMove, mover) === 1 ? 'for' : 'against';
}

/** Raise `classification` to the worst band its centipawn loss demands; never lowers it. */
function applyCpLossFloor(
  classification: MoveClassification,
  cpLoss: number,
  canBeMiss: boolean,
): MoveClassification {
  if (cpLoss >= CP_LOSS_FLOORS.blunder) return 'Blunder';
  if (classification === 'Blunder' || classification === 'Miss') return classification;
  if (cpLoss >= CP_LOSS_FLOORS.mistake) return canBeMiss ? 'Miss' : 'Mistake';
  if (classification === 'Mistake') return classification;
  return cpLoss >= CP_LOSS_FLOORS.inaccuracy ? 'Inaccuracy' : classification;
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
 *   worth of expected points (gives back the swing) without dropping into a losing position; if the
 *   mover does drop below `MISS_MIN_EXPECTED_POINTS`, it is a `Blunder`.
 * - Otherwise the expected-points loss band: `Best`, `Good`, `Inaccuracy`, `Mistake`, `Blunder`.
 *
 * Mate transitions override those bands (unless the engine's own move was played):
 * - Allowing the opponent a forced mate is always a `Blunder`.
 * - Losing the mover's forced mate for a non-mating score is a `Blunder` below
 *   `MISSED_MATE_MIN_EXPECTED_POINTS`, otherwise a `Miss` after an opponent error, else a `Mistake`.
 *
 * Finally, a large centipawn loss floors the result (`CP_LOSS_FLOORS`).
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

  const mateBefore = mateOutlook(ply.bestScore, mover, mover);
  const mateAfter = mateOutlook(ply.scoreAfter, sideAfter, mover);
  // Mate scores are clamped to ±1000, so a larger centipawn score on the other side of a mate
  // would read as a loss. A mover who is mating, or was already being mated, has lost nothing.
  const noCpLoss = playedBest || mateAfter === 'for' || mateBefore === 'against';
  const sign = mover === 'w' ? 1 : -1;
  const cpLoss = noCpLoss
    ? 0
    : Math.round(
        Math.max(
          0,
          sign * (scoreToCp(ply.bestScore, mover) - scoreToCp(ply.scoreAfter, sideAfter)),
        ),
      );
  const allowedForcedMate =
    !context.isBook && !playedBest && mateAfter === 'against' && mateBefore !== 'against';

  const result = (classification: MoveClassification): ClassifiedPly => ({
    classification,
    expectedBefore,
    expectedAfter,
    expectedPointsLoss,
    cpLoss,
    allowedForcedMate,
  });

  if (context.isBook) return result('Book');
  if (allowedForcedMate) return result('Blunder');

  const opponentErred =
    context.previous?.classification === 'Mistake' ||
    context.previous?.classification === 'Blunder';
  const canBeMiss = opponentErred && expectedAfter >= MISS_MIN_EXPECTED_POINTS;

  // Decided here alone: the clamped mate score would otherwise trip the centipawn floors.
  if (!playedBest && mateBefore === 'for' && mateAfter !== 'for') {
    if (expectedAfter < MISSED_MATE_MIN_EXPECTED_POINTS) return result('Blunder');
    return result(opponentErred ? 'Miss' : 'Mistake');
  }

  const band = classifyByExpectedPointsLoss(expectedPointsLoss);

  if (
    band === 'Best' &&
    expectedAfter >= BRILLIANT_MIN_EXPECTED_POINTS &&
    !isRecapture(ply.fenBefore, ply.uci, context.previous) &&
    isSacrifice(ply.fenBefore, ply.uci, ply.fenAfter)
  ) {
    return result(applyCpLossFloor('Brilliant', cpLoss, canBeMiss));
  }

  let classification: MoveClassification = band;
  if (opponentErred && expectedPointsLoss > EXPECTED_POINTS_THRESHOLDS.inaccuracy) {
    classification = canBeMiss ? 'Miss' : 'Blunder';
  }

  return result(applyCpLossFloor(classification, cpLoss, canBeMiss));
}

/** Highest move accuracy each error classification can score. */
const MOVE_ACCURACY_CAPS: Partial<Record<MoveClassification, number>> = {
  Inaccuracy: 65,
  Mistake: 35,
  Miss: 35,
  Blunder: 10,
};
/**
 * An expected-points loss this large, allowing a forced mate, or a centipawn loss this large on a
 * Blunder (or an unclassified move) scores zero.
 */
const CATASTROPHIC_CP_LOSS = CP_LOSS_FLOORS.blunder;
const CATASTROPHIC_EXPECTED_POINTS_LOSS = 0.35;
/** Exponential decay of move accuracy per win-percentage point lost beyond the Best band. */
const ACCURACY_DECAY = 0.1;
/** Centipawn-swing floor on the drop: one win-percentage point per this many centipawns... */
const CP_PER_DROP_POINT = 20;
/** ...beyond this free allowance for engine noise. */
const FREE_CP_LOSS = 100;
/** A move's weight in the weighted mean is its swing in win-percentage points, within 1 to this. */
const MAX_VOLATILITY_WEIGHT = 5.5;
/** Lowest value a move contributes to the harmonic mean, so one zero cannot erase a game. */
const HARMONIC_MEAN_FLOOR = 6;

export interface MoveAccuracyOptions {
  classification?: MoveClassification;
  cpLoss?: number;
  allowedForcedMate?: boolean;
}

/** Win-percentage points a move gave up: the expected-points loss or the centipawn floor. */
function effectiveDrop(expectedPointsLoss: number, cpLoss = 0): number {
  return Math.max(expectedPointsLoss * 100, (cpLoss - FREE_CP_LOSS) / CP_PER_DROP_POINT, 0);
}

/**
 * Per-move accuracy (0–100). Losses within the Best band are free; beyond it accuracy decays
 * exponentially, capped by the Move Classification. Catastrophic moves score zero.
 */
export function moveAccuracy(
  expectedPointsLoss: number,
  options: MoveAccuracyOptions = {},
): number {
  const { classification, cpLoss, allowedForcedMate } = options;
  // A missed mate keeps its band despite the large loss the clamped mate score produces.
  const catastrophicCp =
    (cpLoss ?? 0) >= CATASTROPHIC_CP_LOSS &&
    (classification === undefined || classification === 'Blunder');
  if (
    allowedForcedMate ||
    catastrophicCp ||
    expectedPointsLoss >= CATASTROPHIC_EXPECTED_POINTS_LOSS
  ) {
    return 0;
  }
  const penalized = Math.max(
    0,
    effectiveDrop(expectedPointsLoss, cpLoss) - EXPECTED_POINTS_THRESHOLDS.best * 100,
  );
  const cap = (classification && MOVE_ACCURACY_CAPS[classification]) ?? 100;
  return Math.min(cap, 100 * Math.exp(-ACCURACY_DECAY * penalized));
}

export interface AccuracyMove extends MoveAccuracyOptions {
  classification: MoveClassification;
  expectedPointsLoss: number;
  side: Side;
  expectedBefore?: number;
  expectedAfter?: number;
}

/** How much a move counts in the weighted mean: sharper swings count for more. */
function volatilityWeight(move: AccuracyMove): number {
  const swing = Math.abs((move.expectedAfter ?? 0) - (move.expectedBefore ?? 0)) * 100;
  const volatility = Math.max(swing, effectiveDrop(move.expectedPointsLoss, move.cpLoss));
  return Math.min(MAX_VOLATILITY_WEIGHT, Math.max(1, volatility));
}

/**
 * A side's accuracy, rounded to one decimal: the average of a volatility-weighted mean and a
 * harmonic mean of its move accuracies, so errors are not drowned out by quiet moves. Book moves
 * are excluded; a side with only Book moves scores 100. Undefined without moves.
 */
export function sideAccuracy(moves: readonly AccuracyMove[], side: Side): number | undefined {
  const own = moves.filter((move) => move.side === side);
  if (own.length === 0) return undefined;
  const scored = own.filter((move) => move.classification !== 'Book');
  if (scored.length === 0) return 100;

  let weightedSum = 0;
  let totalWeight = 0;
  let reciprocalSum = 0;
  for (const move of scored) {
    const accuracy = moveAccuracy(move.expectedPointsLoss, move);
    const weight = volatilityWeight(move);
    weightedSum += accuracy * weight;
    totalWeight += weight;
    reciprocalSum += 1 / Math.max(HARMONIC_MEAN_FLOOR, accuracy);
  }
  const blended = (weightedSum / totalWeight + scored.length / reciprocalSum) / 2;
  return Math.round(blended * 10) / 10;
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

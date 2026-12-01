import { Chess } from 'chess.js';
import { getMainLine, parsePgn } from '../analysis';
import type { EvaluatedMove, GameReviewRecord, MoveClassification, Side } from '../domain';
import { sideToMoveFromFen, type EngineAdapter, type EngineScore } from '../engine';
import { expectedPoints, scoreToCp, sideOfPly } from './classify';

/** Move Classifications that become Retry Drill moments. */
export const RETRY_DRILL_CLASSIFICATIONS: readonly MoveClassification[] = [
  'Inaccuracy',
  'Mistake',
  'Miss',
  'Blunder',
];

/**
 * Forgiving tolerance: an attempt is accepted when it loses at most this many expected points
 * (0–1 win probability) against the engine's best move — roughly 35–50 cp in a balanced position.
 */
export const RETRY_DRILL_TOLERANCE = 0.04;

/** Search depth for judging Retry Drill attempts (matches the Game Review depth). */
export const RETRY_DRILL_DEPTH = 14;

export type RetryDrillSide = Side | 'both';

/** `remaining` skips the positions the player already solved; `all` replays every position. */
export type RetryDrillMode = 'all' | 'remaining';

/** One position from a Game Review where the player chose an Inaccuracy, Mistake, Miss or Blunder. */
export interface RetryDrillMoment {
  ply: number;
  side: Side;
  /** Position the player has to solve (before the reviewed move). */
  fenBefore: string;
  playedUci: string;
  playedSan: string;
  classification: MoveClassification;
  bestMoveUci?: string;
  bestMoveSan?: string;
  cpLoss?: number;
}

/**
 * Retry Drill moments for `side` in move order. Moments follow the review's main line; extraction
 * stops at the first reviewed move that does not match the review's PGN. In `remaining` mode the
 * plies in `retryCompletedPlies` are left out.
 */
export function extractRetryDrillMoments(
  review: GameReviewRecord,
  side: RetryDrillSide,
  mode: RetryDrillMode = 'all',
): RetryDrillMoment[] {
  const parsed = parsePgn(review.pgn);
  if (!parsed.ok) return [];
  const line = getMainLine(parsed.value);
  const moments: RetryDrillMoment[] = [];
  const completed = new Set(mode === 'remaining' ? review.retryCompletedPlies : []);
  // Walk by index: a game from a custom FEN starts at a non-zero ply, so `ply` is not an index.
  for (let i = 0; i < review.moves.length; i++) {
    const move = review.moves[i] as EvaluatedMove;
    const before = line[i];
    const node = line[i + 1];
    if (!before || node?.ply !== move.ply || node.move?.uci !== move.uci) break;
    const moveSide = sideOfPly(move.ply);
    if (side !== 'both' && moveSide !== side) continue;
    if (!RETRY_DRILL_CLASSIFICATIONS.includes(move.classification)) continue;
    if (completed.has(move.ply)) continue;
    moments.push({
      ply: move.ply,
      side: moveSide,
      fenBefore: before.fen,
      playedUci: move.uci,
      playedSan: move.san,
      classification: move.classification,
      ...(move.bestMoveUci ? { bestMoveUci: move.bestMoveUci } : {}),
      ...(move.bestMoveSan ? { bestMoveSan: move.bestMoveSan } : {}),
      ...(move.cpLoss !== undefined ? { cpLoss: move.cpLoss } : {}),
    });
  }
  return moments;
}

/** Sides that have at least one Retry Drill moment in the review, White first. */
export function retryDrillSides(review: GameReviewRecord): Side[] {
  const sides = new Set(extractRetryDrillMoments(review, 'both').map((moment) => moment.side));
  return (['white', 'black'] as const).filter((side) => sides.has(side));
}

export type RetryAttemptVerdict = 'accepted' | 'rejected' | 'illegal';

export interface RetryAttempt {
  verdict: RetryAttemptVerdict;
  uci: string;
  san?: string;
  /** Position after the attempted move (absent when illegal). */
  fenAfter?: string;
  /** Expected points (0–1) given up against the engine's best move. */
  expectedPointsLoss: number;
  /** Centipawns given up against the engine's best move (mates count as ±1000). */
  cpLoss: number;
  message: string;
}

export interface EvaluateRetryAttemptOptions {
  tolerance?: number;
  depth?: number;
}

async function topScore(
  engine: EngineAdapter,
  fen: string,
  depth: number,
): Promise<{ score: EngineScore; bestUci?: string }> {
  const chess = new Chess(fen);
  if (chess.isCheckmate()) return { score: { type: 'mate', value: 0 } };
  if (chess.isStalemate() || chess.isInsufficientMaterial()) {
    return { score: { type: 'cp', value: 0 } };
  }
  const [top] = await engine.analyze(fen, { depth, multiPv: 1 });
  if (!top) throw new Error('Stockfish returned no evaluation for this position.');
  return { score: top.score, bestUci: top.pv[0] };
}

function formatPawns(cp: number): string {
  return (cp / 100).toFixed(2);
}

/**
 * Judge a Retry Drill attempt. The engine's best move is accepted outright; any other legal move
 * is accepted when its expected-points loss against the best move is within `tolerance`.
 * Replaying the move from the game is always rejected. Without an engine only the Game Review's
 * best move is accepted.
 */
export async function evaluateRetryAttempt(
  engine: EngineAdapter | null,
  moment: RetryDrillMoment,
  uci: string,
  options: EvaluateRetryAttemptOptions = {},
): Promise<RetryAttempt> {
  const tolerance = options.tolerance ?? RETRY_DRILL_TOLERANCE;
  const depth = options.depth ?? RETRY_DRILL_DEPTH;

  const chess = new Chess(moment.fenBefore);
  let san: string;
  try {
    san = chess.move({
      from: uci.slice(0, 2),
      to: uci.slice(2, 4),
      ...(uci.length === 5 ? { promotion: uci[4] } : {}),
    }).san;
  } catch {
    return {
      verdict: 'illegal',
      uci,
      expectedPointsLoss: 0,
      cpLoss: 0,
      message: 'That move is not legal here.',
    };
  }
  const fenAfter = chess.fen();
  const base = { uci, san, fenAfter };

  if (uci === moment.bestMoveUci) {
    return {
      ...base,
      verdict: 'accepted',
      expectedPointsLoss: 0,
      cpLoss: 0,
      message: `${san} is the engine's best move!`,
    };
  }
  if (uci === moment.playedUci) {
    return {
      ...base,
      verdict: 'rejected',
      expectedPointsLoss: 0,
      cpLoss: moment.cpLoss ?? 0,
      message: `${san} is the move you played in the game — look for something stronger.`,
    };
  }

  if (!engine) {
    return {
      ...base,
      verdict: 'rejected',
      expectedPointsLoss: 0,
      cpLoss: 0,
      message: `Stockfish is unavailable, so only the Game Review's best move is accepted here.`,
    };
  }
  const best = await topScore(engine, moment.fenBefore, depth);
  if (best.bestUci === uci) {
    return {
      ...base,
      verdict: 'accepted',
      expectedPointsLoss: 0,
      cpLoss: 0,
      message: `${san} is the engine's best move!`,
    };
  }
  const after = await topScore(engine, fenAfter, depth);
  const mover = sideToMoveFromFen(moment.fenBefore);
  const sideAfter = sideToMoveFromFen(fenAfter);
  const expectedPointsLoss = Math.max(
    0,
    expectedPoints(best.score, mover, mover) - expectedPoints(after.score, sideAfter, mover),
  );
  const sign = mover === 'w' ? 1 : -1;
  const cpLoss = Math.round(
    Math.max(0, sign * (scoreToCp(best.score, mover) - scoreToCp(after.score, sideAfter))),
  );

  if (expectedPointsLoss <= tolerance) {
    return {
      ...base,
      verdict: 'accepted',
      expectedPointsLoss,
      cpLoss,
      message:
        cpLoss === 0
          ? `${san} is as strong as the engine's best move!`
          : `${san} works — only ${formatPawns(cpLoss)} pawns behind the engine's best move.`,
    };
  }
  return {
    ...base,
    verdict: 'rejected',
    expectedPointsLoss,
    cpLoss,
    message: `${san} is still inaccurate: it gives up ${formatPawns(cpLoss)} pawns (${Math.round(
      expectedPointsLoss * 100,
    )}% win chance) compared with the best move. Try again or take a hint.`,
  };
}

export type RetryMomentOutcome = 'solved' | 'solved-with-hint' | 'revealed' | 'skipped';

/** Hint stages: 0 none, 1 highlight the piece to move, 2 show the best-move arrow. */
export type RetryHintLevel = 0 | 1 | 2;

export interface RetryDrillState {
  moments: RetryDrillMoment[];
  /** Index of the current moment; equals `moments.length` once the Retry Drill is complete. */
  index: number;
  hintLevel: RetryHintLevel;
  revealed: boolean;
  attempts: number;
  lastAttempt: RetryAttempt | null;
  /** Outcome per moment ply, set once the moment is solved, revealed or skipped. */
  outcomes: Record<number, RetryMomentOutcome>;
  /** Plies solved with the first legal attempt and no help. */
  firstTryPlies: number[];
}

export function createRetryDrill(moments: RetryDrillMoment[]): RetryDrillState {
  return {
    moments,
    index: 0,
    hintLevel: 0,
    revealed: false,
    attempts: 0,
    lastAttempt: null,
    outcomes: {},
    firstTryPlies: [],
  };
}

export function currentRetryMoment(state: RetryDrillState): RetryDrillMoment | null {
  return state.moments[state.index] ?? null;
}

export function isRetryDrillComplete(state: RetryDrillState): boolean {
  return state.index >= state.moments.length;
}

/** True once the current moment has been solved (the board then waits for Next Position). */
export function isCurrentMomentSolved(state: RetryDrillState): boolean {
  const moment = currentRetryMoment(state);
  return moment !== null && state.lastAttempt?.verdict === 'accepted';
}

export function recordRetryAttempt(state: RetryDrillState, attempt: RetryAttempt): RetryDrillState {
  const moment = currentRetryMoment(state);
  if (!moment || isCurrentMomentSolved(state)) return state;
  if (attempt.verdict === 'illegal') return { ...state, lastAttempt: attempt };
  const attempts = state.attempts + 1;
  if (attempt.verdict === 'rejected') return { ...state, attempts, lastAttempt: attempt };
  const outcome: RetryMomentOutcome = state.revealed
    ? 'revealed'
    : state.hintLevel > 0
      ? 'solved-with-hint'
      : 'solved';
  return {
    ...state,
    attempts,
    lastAttempt: attempt,
    outcomes: { ...state.outcomes, [moment.ply]: outcome },
    firstTryPlies:
      outcome === 'solved' && attempts === 1
        ? [...state.firstTryPlies, moment.ply]
        : state.firstTryPlies,
  };
}

/** Advance the hint: first the piece to move, then the best-move arrow. */
export function requestRetryHint(state: RetryDrillState): RetryDrillState {
  if (!currentRetryMoment(state) || isCurrentMomentSolved(state)) return state;
  return { ...state, hintLevel: state.hintLevel === 0 ? 1 : 2 };
}

/** Show the best move; the moment then counts as revealed even if the player plays it. */
export function revealRetryBest(state: RetryDrillState): RetryDrillState {
  const moment = currentRetryMoment(state);
  if (!moment || isCurrentMomentSolved(state)) return state;
  return {
    ...state,
    revealed: true,
    hintLevel: 2,
    outcomes: { ...state.outcomes, [moment.ply]: 'revealed' },
  };
}

/** Move to the next moment; an unsolved, unrevealed moment counts as skipped. */
export function nextRetryMoment(state: RetryDrillState): RetryDrillState {
  const moment = currentRetryMoment(state);
  if (!moment) return state;
  const outcomes = state.outcomes[moment.ply]
    ? state.outcomes
    : { ...state.outcomes, [moment.ply]: 'skipped' as const };
  return {
    ...state,
    index: state.index + 1,
    hintLevel: 0,
    revealed: false,
    attempts: 0,
    lastAttempt: null,
    outcomes,
  };
}

export interface RetryDrillHint {
  /** Square of the piece to move (hint level 1+). */
  square?: string;
  /** Best move in UCI (hint level 2 or revealed). */
  arrow?: { from: string; to: string };
}

export function retryDrillHint(state: RetryDrillState): RetryDrillHint {
  const best = currentRetryMoment(state)?.bestMoveUci;
  if (!best || state.hintLevel === 0) return {};
  const square = best.slice(0, 2);
  return state.hintLevel === 1
    ? { square }
    : { square, arrow: { from: square, to: best.slice(2, 4) } };
}

export interface RetryDrillSummary {
  total: number;
  solved: number;
  solvedFirstTry: number;
  solvedWithHint: number;
  revealed: number;
  skipped: number;
  /** Plies the player solved (with or without hints), for `retryCompletedPlies`. */
  solvedPlies: number[];
}

export function summarizeRetryDrill(state: RetryDrillState): RetryDrillSummary {
  const outcomes = state.moments.map((moment) => state.outcomes[moment.ply]);
  const count = (outcome: RetryMomentOutcome) => outcomes.filter((o) => o === outcome).length;
  return {
    total: state.moments.length,
    solved: count('solved') + count('solved-with-hint'),
    solvedFirstTry: state.firstTryPlies.length,
    solvedWithHint: count('solved-with-hint'),
    revealed: count('revealed'),
    skipped: count('skipped'),
    solvedPlies: state.moments
      .filter((moment) => {
        const outcome = state.outcomes[moment.ply];
        return outcome === 'solved' || outcome === 'solved-with-hint';
      })
      .map((moment) => moment.ply),
  };
}

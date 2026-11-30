import { Chess, type Move } from 'chess.js';
import type { Key } from 'chessground/types';
import type { BoardArrow, BoardSquareHighlight, PromotionPiece, Side } from '../domain';
import { soundKindFromMoveFlags, type ChessSoundKind } from '../lib/sound';
import {
  isLiveCheckmateDrillExercise,
  type CheckmateDrillExercise,
  type CheckmatePattern,
  type LiveCheckmateDrillExercise,
  type ScriptedCheckmateDrillExercise,
} from './types';

/** 0 = no hint; 1 = concept; 2 = piece; 3 = move. */
export type CheckmateHintTier = 0 | 1 | 2 | 3;

/**
 * - `playing`: waiting for the player's move.
 * - `thinking`: live exercises only; waiting for the defender's reply.
 * - `failed`: live exercises only; the game was drawn. Take back or restart.
 * - `exercise-complete`: this exercise is solved; others remain.
 * - `pattern-complete`: every exercise of the pattern has been solved in this session.
 */
export type CheckmateDrillStatus =
  'playing' | 'thinking' | 'failed' | 'exercise-complete' | 'pattern-complete';

/** Why a live exercise ended without checkmate. */
export type CheckmateDrillFailureReason =
  'stalemate' | 'insufficient-material' | 'threefold-repetition' | 'fifty-move-draw';

/** The recommended move behind the Piece and Move tiers of a live exercise. */
export interface CheckmateDrillLiveHint {
  uci: string;
  san: string;
  from: Key;
  to: Key;
  /** Piece name, e.g. `queen`. */
  piece: string;
}

/** A live position with the player to move, restorable by Take back. */
export interface CheckmateDrillSnapshot {
  fen: string;
  ply: number;
  lastMove: [Key, Key] | null;
  positionCounts: Record<string, number>;
}

/** Immutable Drill Mode state for one Checkmate Pattern. */
export interface CheckmateDrillSession {
  pattern: CheckmatePattern;
  exerciseIndex: number;
  playerSide: Side;
  /** Position after every move played so far. */
  fen: string;
  /**
   * Number of moves on the board. In scripted exercises the next player move is
   * `solution[ply]`.
   */
  ply: number;
  status: CheckmateDrillStatus;
  /** Highest Hint Ladder tier revealed for the current move. */
  hintTier: CheckmateHintTier;
  /** Wrong moves played during this run of the exercise. */
  wrongAttempts: number;
  /** Message about the last submitted move; null before the first one. */
  feedback: string | null;
  lastMove: [Key, Key] | null;
  /** Exercise IDs solved during this session. */
  completedExerciseIds: string[];
  failureReason: CheckmateDrillFailureReason | null;
  /** Live exercises: the position before each player move, oldest first. */
  history: CheckmateDrillSnapshot[];
  /** Live exercises: occurrences of each position in this attempt, for threefold repetition. */
  positionCounts: Record<string, number>;
  /** Live exercises: the recommendation for the current position, once looked up. */
  liveHint: CheckmateDrillLiveHint | null;
}

export interface CheckmateDrillMove {
  from: string;
  to: string;
  promotion?: PromotionPiece;
}

export interface CheckmateDrillPlayedMove {
  san: string;
  from: Key;
  to: Key;
  promotion?: PromotionPiece;
  /** Position right after this move. */
  fen: string;
  soundKind: ChessSoundKind;
}

export type CheckmateDrillOutcome =
  'correct' | 'wrong' | 'illegal' | 'failed' | 'exercise-complete' | 'pattern-complete';

export interface CheckmateDrillMoveResult {
  session: CheckmateDrillSession;
  outcome: CheckmateDrillOutcome;
  /** Cue for the player's move; `error` for a wrong move, null when nothing happened. */
  soundKind: ChessSoundKind | null;
  /** The accepted player move. */
  playerMove?: CheckmateDrillPlayedMove;
  /** The authored or live defender reply, already applied to `session.fen`. */
  opponentReply?: CheckmateDrillPlayedMove;
}

/** Everything the Hint Ladder has revealed for the current move. */
export interface CheckmateDrillHint {
  tier: CheckmateHintTier;
  /** Tier 1+: the idea, naming no board shapes. */
  concept: string | null;
  /** Tier 2+: which piece to move. */
  piece: string | null;
  /** Tier 3: the move itself. */
  move: string | null;
  san: string | null;
  /** Board decorations for the current tier: the piece's square, then the move arrow. */
  arrows: BoardArrow[];
  highlights: BoardSquareHighlight[];
}

export const PIECE_NAMES = {
  p: 'pawn',
  n: 'knight',
  b: 'bishop',
  r: 'rook',
  q: 'queen',
  k: 'king',
} as const;

const FAILURE_MESSAGES: Record<CheckmateDrillFailureReason, string> = {
  stalemate:
    'Stalemate: the side to move has no legal move but is not in check, so the game is drawn.',
  'insufficient-material':
    'Draw by insufficient material: there is not enough material left to force checkmate.',
  'threefold-repetition':
    'Draw by threefold repetition: this position has now appeared three times.',
  'fifty-move-draw':
    'Draw by the 50-move rule: fifty moves each passed without a capture or pawn move.',
};

/** Placement, side to move, castling and en passant: what makes two positions "the same". */
export function positionKey(fen: string): string {
  return fen.split(' ').slice(0, 4).join(' ');
}

function countPosition(counts: Record<string, number>, fen: string): Record<string, number> {
  const key = positionKey(fen);
  return { ...counts, [key]: (counts[key] ?? 0) + 1 };
}

/** Splits a UCI move such as `e7e8q`, returning null for any other notation. */
export function parseUciMove(uci: string): CheckmateDrillMove | null {
  const match = /^([a-h][1-8])([a-h][1-8])([qrbn])?$/.exec(uci);
  if (!match) return null;
  return {
    from: match[1]!,
    to: match[2]!,
    ...(match[3] ? { promotion: match[3] as PromotionPiece } : {}),
  };
}

export function getCheckmateDrillExercise(session: CheckmateDrillSession): CheckmateDrillExercise {
  return session.pattern.drill[session.exerciseIndex]!;
}

function startExercise(
  pattern: CheckmatePattern,
  exerciseIndex: number,
  completedExerciseIds: string[],
): CheckmateDrillSession {
  const exercise = pattern.drill[exerciseIndex];
  if (!exercise) {
    throw new Error(`Checkmate Pattern "${pattern.id}" has no exercise ${exerciseIndex}`);
  }
  return {
    pattern,
    exerciseIndex,
    playerSide: exercise.side,
    fen: exercise.startFen,
    ply: 0,
    status: 'playing',
    hintTier: 0,
    wrongAttempts: 0,
    feedback: null,
    lastMove: null,
    completedExerciseIds,
    failureReason: null,
    history: [],
    positionCounts: isLiveCheckmateDrillExercise(exercise)
      ? countPosition({}, new Chess(exercise.startFen).fen())
      : {},
    liveHint: null,
  };
}

export function createCheckmateDrillSession(
  pattern: CheckmatePattern,
  exerciseIndex = 0,
  completedExerciseIds: readonly string[] = [],
): CheckmateDrillSession {
  return startExercise(pattern, exerciseIndex, [...new Set(completedExerciseIds)]);
}

/** Moves on to the following exercise, wrapping to the first after the last. */
export function nextCheckmateDrillExercise(session: CheckmateDrillSession): CheckmateDrillSession {
  return startExercise(
    session.pattern,
    (session.exerciseIndex + 1) % session.pattern.drill.length,
    session.completedExerciseIds,
  );
}

export function restartCheckmateDrillExercise(
  session: CheckmateDrillSession,
): CheckmateDrillSession {
  return startExercise(session.pattern, session.exerciseIndex, session.completedExerciseIds);
}

/** Plays a move on `chess`, returning null when it is illegal. */
function tryMove(chess: Chess, move: string | CheckmateDrillMove): Move | null {
  try {
    return chess.move(move);
  } catch {
    return null;
  }
}

function playedMove(chess: Chess, move: Move): CheckmateDrillPlayedMove {
  return {
    san: move.san,
    from: move.from as Key,
    to: move.to as Key,
    ...(move.promotion ? { promotion: move.promotion as PromotionPiece } : {}),
    fen: chess.fen(),
    soundKind: soundKindFromMoveFlags({
      isCheckmate: chess.isCheckmate(),
      isCheck: chess.isCheck(),
      isPromotion: move.isPromotion(),
      isCastle: move.isKingsideCastle() || move.isQueensideCastle(),
      isCapture: move.isCapture() || move.isEnPassant(),
    }),
  };
}

/** Records the exercise as solved by the mating move just played. */
function completeExercise(
  session: CheckmateDrillSession,
  playerMove: CheckmateDrillPlayedMove,
): CheckmateDrillMoveResult {
  const { id } = getCheckmateDrillExercise(session);
  const completedExerciseIds = [...new Set([...session.completedExerciseIds, id])];
  const status = session.pattern.drill.every((item) => completedExerciseIds.includes(item.id))
    ? 'pattern-complete'
    : 'exercise-complete';
  return {
    session: {
      ...session,
      fen: playerMove.fen,
      ply: session.ply + 1,
      status,
      hintTier: 0,
      liveHint: null,
      feedback: `Checkmate! ${playerMove.san} solves the exercise.`,
      lastMove: [playerMove.from, playerMove.to],
      completedExerciseIds,
    },
    outcome: status,
    soundKind: playerMove.soundKind,
    playerMove,
  };
}

/** The draw, if any, reached by the latest move of a live exercise. */
function findDraw(
  chess: Chess,
  positionCounts: Record<string, number>,
): CheckmateDrillFailureReason | null {
  if (chess.isCheckmate()) return null;
  if (chess.isStalemate()) return 'stalemate';
  if (chess.isInsufficientMaterial()) return 'insufficient-material';
  if ((positionCounts[positionKey(chess.fen())] ?? 0) >= 3) return 'threefold-repetition';
  if (chess.isDrawByFiftyMoves()) return 'fifty-move-draw';
  return null;
}

/** Puts a live move on the board, failing the exercise if it draws the game. */
function advanceLiveSession(
  session: CheckmateDrillSession,
  chess: Chess,
  move: CheckmateDrillPlayedMove,
  next: 'playing' | 'thinking',
): CheckmateDrillSession {
  const positionCounts = countPosition(session.positionCounts, move.fen);
  const failureReason = findDraw(chess, positionCounts);
  let feedback: string;
  if (failureReason) {
    feedback = `${FAILURE_MESSAGES[failureReason]} Take back or restart to try again.`;
  } else if (next === 'thinking') {
    feedback = `You played ${move.san}. The defender is thinking.`;
  } else {
    feedback = `The defender replied ${move.san}. Your move.`;
  }
  return {
    ...session,
    fen: move.fen,
    ply: session.ply + 1,
    status: failureReason ? 'failed' : next,
    failureReason,
    hintTier: 0,
    liveHint: null,
    feedback,
    lastMove: [move.from, move.to],
    positionCounts,
  };
}

/** Free play: every legal move stands, and only the result of the game is judged. */
function submitLiveMove(
  session: CheckmateDrillSession,
  chess: Chess,
  played: Move,
): CheckmateDrillMoveResult {
  const playerMove = playedMove(chess, played);
  const snapshot: CheckmateDrillSnapshot = {
    fen: session.fen,
    ply: session.ply,
    lastMove: session.lastMove,
    positionCounts: session.positionCounts,
  };
  const recorded = { ...session, history: [...session.history, snapshot] };
  if (chess.isCheckmate()) {
    return completeExercise(recorded, playerMove);
  }
  const advanced = advanceLiveSession(recorded, chess, playerMove, 'thinking');
  return {
    session: advanced,
    outcome: advanced.status === 'failed' ? 'failed' : 'correct',
    soundKind: playerMove.soundKind,
    playerMove,
  };
}

/**
 * Checks the player's move. Live exercises accept any legal move. In scripted
 * exercises, earlier plies require the authored move and are answered
 * with the authored reply. The final mating ply accepts any immediate checkmate. A
 * rejected move leaves the board unchanged so the player can retry at once.
 */
export function submitCheckmateDrillMove(
  session: CheckmateDrillSession,
  move: CheckmateDrillMove,
): CheckmateDrillMoveResult {
  const chess = new Chess(session.fen);
  const played = session.status === 'playing' ? tryMove(chess, move) : null;
  if (!played) {
    return { session, outcome: 'illegal', soundKind: null };
  }

  const exercise = getCheckmateDrillExercise(session);
  if (isLiveCheckmateDrillExercise(exercise)) {
    return submitLiveMove(session, chess, played);
  }
  const isFinalPly = session.ply === exercise.solution.length - 1;
  const expected = new Chess(session.fen).move(exercise.solution[session.ply]!);
  const accepted = isFinalPly
    ? chess.isCheckmate()
    : played.from === expected.from &&
      played.to === expected.to &&
      played.promotion === expected.promotion;

  if (!accepted) {
    return {
      session: {
        ...session,
        wrongAttempts: session.wrongAttempts + 1,
        feedback: isFinalPly
          ? `Not quite: ${played.san} is not checkmate. Try again.`
          : `Not quite: ${played.san} leaves the mating line. Try again.`,
      },
      outcome: 'wrong',
      soundKind: 'error',
    };
  }

  const playerMove = playedMove(chess, played);

  if (!isFinalPly) {
    const reply = playedMove(chess, chess.move(exercise.solution[session.ply + 1]!));
    return {
      session: {
        ...session,
        fen: reply.fen,
        ply: session.ply + 2,
        hintTier: 0,
        feedback: `Correct: ${playerMove.san}. The reply is ${reply.san}; keep going.`,
        lastMove: [reply.from, reply.to],
      },
      outcome: 'correct',
      soundKind: playerMove.soundKind,
      playerMove,
      opponentReply: reply,
    };
  }

  return completeExercise(session, playerMove);
}

/**
 * Applies the defender's reply (UCI or SAN) to a live exercise that is `thinking`.
 * Anything else, including an illegal move, leaves the session unchanged.
 */
export function applyCheckmateDrillDefenderMove(
  session: CheckmateDrillSession,
  move: string | CheckmateDrillMove,
): CheckmateDrillMoveResult {
  const chess = new Chess(session.fen);
  const played =
    session.status === 'thinking'
      ? tryMove(chess, typeof move === 'string' ? (parseUciMove(move) ?? move) : move)
      : null;
  if (!played) {
    return { session, outcome: 'illegal', soundKind: null };
  }
  const opponentReply = playedMove(chess, played);
  if (chess.isCheckmate()) {
    return {
      session: {
        ...session,
        fen: opponentReply.fen,
        ply: session.ply + 1,
        status: 'failed',
        failureReason: null,
        hintTier: 0,
        liveHint: null,
        feedback: `Checkmated by ${opponentReply.san}. Take back or restart to try again.`,
        lastMove: [opponentReply.from, opponentReply.to],
        positionCounts: countPosition(session.positionCounts, opponentReply.fen),
      },
      outcome: 'failed',
      soundKind: opponentReply.soundKind,
      opponentReply,
    };
  }
  const advanced = advanceLiveSession(session, chess, opponentReply, 'playing');
  return {
    session: advanced,
    outcome: advanced.status === 'failed' ? 'failed' : 'correct',
    soundKind: opponentReply.soundKind,
    opponentReply,
  };
}

/** Whether an unsolved live exercise has a player move to undo. */
export function canTakeBackCheckmateDrillMove(session: CheckmateDrillSession): boolean {
  return (
    session.history.length > 0 &&
    (session.status === 'playing' ||
      session.status === 'thinking' ||
      session.status === 'failed') &&
    isLiveCheckmateDrillExercise(getCheckmateDrillExercise(session))
  );
}

/**
 * Returns to the position before the latest player move, undoing the defender's reply
 * along with it if one was played.
 */
export function takeBackCheckmateDrillMove(session: CheckmateDrillSession): CheckmateDrillSession {
  const snapshot = session.history.at(-1);
  if (!snapshot || !canTakeBackCheckmateDrillMove(session)) {
    return session;
  }
  return {
    ...session,
    ...snapshot,
    history: session.history.slice(0, -1),
    status: 'playing',
    failureReason: null,
    hintTier: 0,
    liveHint: null,
    feedback: null,
  };
}

/**
 * Stores the recommendation for a live exercise's current position. A move that is not
 * legal there (a stale search result) is ignored.
 */
export function setCheckmateDrillLiveHint(
  session: CheckmateDrillSession,
  liveHint: CheckmateDrillLiveHint | null,
): CheckmateDrillSession {
  if (
    session.status !== 'playing' ||
    !isLiveCheckmateDrillExercise(getCheckmateDrillExercise(session))
  ) {
    return session;
  }
  const move = liveHint ? parseUciMove(liveHint.uci) : null;
  if (liveHint && !(move && tryMove(new Chess(session.fen), move))) {
    return session;
  }
  return { ...session, liveHint };
}

/** Climbs one rung of the Hint Ladder (max Tier 3). */
export function requestCheckmateDrillHint(session: CheckmateDrillSession): CheckmateDrillSession {
  if (session.status !== 'playing' || session.hintTier >= 3) {
    return session;
  }
  return { ...session, hintTier: (session.hintTier + 1) as CheckmateHintTier };
}

/** Live exercises: the authored concept, then the engine's recommended piece and move. */
function getLiveHint(
  session: CheckmateDrillSession,
  exercise: LiveCheckmateDrillExercise,
  tier: CheckmateHintTier,
): CheckmateDrillHint {
  const target = tier >= 2 ? session.liveHint : null;
  const move = tier >= 3 ? target : null;
  return {
    tier,
    concept: tier >= 1 ? exercise.conceptHint : null,
    piece: target ? `Move the ${target.piece} on ${target.from}.` : null,
    move: move ? `Play ${move.san}.` : null,
    san: move?.san ?? null,
    arrows: move ? [{ orig: move.from, dest: move.to, brush: 'green' }] : [],
    highlights: target && tier === 2 ? [{ square: target.from, brush: 'blue' }] : [],
  };
}

/**
 * Scripted exercises: the authored cues describe the first move; later moves keep the
 * concept and describe their own piece and move.
 */
function getScriptedHint(
  session: CheckmateDrillSession,
  exercise: ScriptedCheckmateDrillExercise,
  tier: CheckmateHintTier,
): CheckmateDrillHint {
  const target = tier >= 2 ? new Chess(session.fen).move(exercise.solution[session.ply]!) : null;
  const isFirstMove = session.ply === 0;
  const isFinalPly = session.ply === exercise.solution.length - 1;
  const concept =
    tier >= 1
      ? isFirstMove
        ? exercise.hints.concept
        : isFinalPly
          ? `Finish the ${session.pattern.name}: deliver checkmate on this move.`
          : `Keep the forcing ${session.pattern.name} sequence going without letting the king escape.`
      : null;

  return {
    tier,
    concept,
    piece: target
      ? isFirstMove
        ? exercise.hints.piece
        : `Move the ${PIECE_NAMES[target.piece]} on ${target.from}.`
      : null,
    move: target && tier >= 3 ? (isFirstMove ? exercise.hints.move : `Play ${target.san}.`) : null,
    san: target && tier >= 3 ? target.san : null,
    arrows:
      target && tier >= 3
        ? [{ orig: target.from as Key, dest: target.to as Key, brush: 'green' }]
        : [],
    highlights: target && tier === 2 ? [{ square: target.from as Key, brush: 'blue' }] : [],
  };
}

/** The revealed hint for the current move. */
export function getCheckmateDrillHint(session: CheckmateDrillSession): CheckmateDrillHint {
  const tier = session.status === 'playing' ? session.hintTier : 0;
  const exercise = getCheckmateDrillExercise(session);
  return isLiveCheckmateDrillExercise(exercise)
    ? getLiveHint(session, exercise, tier)
    : getScriptedHint(session, exercise, tier);
}

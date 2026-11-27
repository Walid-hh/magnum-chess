import { Chess, type Move } from 'chess.js';
import type { Key } from 'chessground/types';
import type { BoardArrow, BoardSquareHighlight, PromotionPiece, Side } from '../domain';
import { soundKindFromMoveFlags, type ChessSoundKind } from '../lib/sound';
import type { CheckmateDrillExercise, CheckmatePattern } from './types';

/** 0 = no hint; 1 = concept; 2 = piece; 3 = move. */
export type CheckmateHintTier = 0 | 1 | 2 | 3;

/**
 * - `playing`: waiting for the player's move.
 * - `exercise-complete`: this exercise is solved; others remain.
 * - `pattern-complete`: every exercise of the pattern has been solved in this session.
 */
export type CheckmateDrillStatus = 'playing' | 'exercise-complete' | 'pattern-complete';

/** Immutable Drill Mode state for one Checkmate Pattern. */
export interface CheckmateDrillSession {
  pattern: CheckmatePattern;
  exerciseIndex: number;
  playerSide: Side;
  /** Position after every move played so far. */
  fen: string;
  /** Number of solution moves on the board; the next player move is `solution[ply]`. */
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
  'correct' | 'wrong' | 'illegal' | 'exercise-complete' | 'pattern-complete';

export interface CheckmateDrillMoveResult {
  session: CheckmateDrillSession;
  outcome: CheckmateDrillOutcome;
  /** Cue for the player's move; `error` for a wrong move, null when nothing happened. */
  soundKind: ChessSoundKind | null;
  /** The accepted player move. */
  playerMove?: CheckmateDrillPlayedMove;
  /** The authored reply, already applied to `session.fen`. */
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

const PIECE_NAMES = {
  p: 'pawn',
  n: 'knight',
  b: 'bishop',
  r: 'rook',
  q: 'queen',
  k: 'king',
} as const;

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

/**
 * Checks the player's move. Earlier plies require the authored move and are answered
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

  const completedExerciseIds = [...new Set([...session.completedExerciseIds, exercise.id])];
  const status = session.pattern.drill.every(({ id }) => completedExerciseIds.includes(id))
    ? 'pattern-complete'
    : 'exercise-complete';
  return {
    session: {
      ...session,
      fen: playerMove.fen,
      ply: session.ply + 1,
      status,
      hintTier: 0,
      feedback: `Checkmate! ${playerMove.san} solves the exercise.`,
      lastMove: [playerMove.from, playerMove.to],
      completedExerciseIds,
    },
    outcome: status,
    soundKind: playerMove.soundKind,
    playerMove,
  };
}

/** Climbs one rung of the Hint Ladder (max Tier 3). */
export function requestCheckmateDrillHint(session: CheckmateDrillSession): CheckmateDrillSession {
  if (session.status !== 'playing' || session.hintTier >= 3) {
    return session;
  }
  return { ...session, hintTier: (session.hintTier + 1) as CheckmateHintTier };
}

/**
 * The revealed hint for the current move. The authored cues describe the first move;
 * later moves keep the concept and describe their own piece and move.
 */
export function getCheckmateDrillHint(session: CheckmateDrillSession): CheckmateDrillHint {
  const tier = session.status === 'playing' ? session.hintTier : 0;
  const exercise = getCheckmateDrillExercise(session);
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

import { Chess, SQUARES, type Color, type Move, type Square } from 'chess.js';
import type { Key } from 'chessground/types';
import type { EngineAdapter } from '../engine';
import {
  parseUciMove,
  PIECE_NAMES,
  positionKey,
  type CheckmateDrillLiveHint,
} from './drillSession';

/**
 * Move sources for live Drill Mode: a full-strength Stockfish search, with a
 * deterministic fallback for the defender and the Hint Ladder when no engine works.
 */

/** Search limits: whichever is reached first, so replies stay quick on slow devices. */
const LIVE_SEARCH_DEPTH = 11;
const LIVE_SEARCH_MOVETIME_MS = 150;
/** Ranked lines for a hint, leaving alternatives when the best move would repeat. */
const LIVE_HINT_MULTI_PV = 3;

const PIECE_VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 } as const;

/** Which side a search plays for: the defender's reply or the player's hint. */
export type LiveDrillQueryRole = 'defender' | 'hint';

export interface LiveDrillQueryOptions {
  /** Picks the fallback; when omitted it is guessed from the material balance. */
  role?: LiveDrillQueryRole;
  signal?: AbortSignal;
  /** Occurrences of each position in this attempt, so hints avoid repetition. */
  positionCounts?: Readonly<Record<string, number>>;
}

function other(color: Color): Color {
  return color === 'w' ? 'b' : 'w';
}

/** File and rank of a square, both 0-7. */
function coordinates(square: Square): [number, number] {
  return [square.charCodeAt(0) - 97, Number(square[1]) - 1];
}

/** King moves between two squares. */
function kingDistance(a: Square, b: Square): number {
  const [aFile, aRank] = coordinates(a);
  const [bFile, bRank] = coordinates(b);
  return Math.max(Math.abs(aFile - bFile), Math.abs(aRank - bRank));
}

/** 0 on the rim, 3 on the four central squares. */
function edgeDistance(square: Square): number {
  const [file, rank] = coordinates(square);
  return Math.min(file, 7 - file, rank, 7 - rank);
}

/** Manhattan distance to the nearest corner. */
function cornerDistance(square: Square): number {
  const [file, rank] = coordinates(square);
  return Math.min(file, 7 - file) + Math.min(rank, 7 - rank);
}

function kingSquare(chess: Chess, color: Color): Square {
  return chess.findPiece({ type: 'k', color })[0]!;
}

function canMateNow(chess: Chess): boolean {
  return chess.moves().some((san) => san.endsWith('#'));
}

/** Legal moves in a stable order, so equal scores always resolve the same way. */
function orderedMoves(chess: Chess): Move[] {
  return chess.moves({ verbose: true }).sort((a, b) => a.lan.localeCompare(b.lan));
}

/** The first move with the lexicographically greatest score. */
function bestMove(moves: readonly Move[], score: (move: Move) => number[]): string | null {
  let best: { uci: string; score: number[] } | null = null;
  for (const move of moves) {
    const candidate = { uci: move.lan, score: score(move) };
    if (!best || isGreater(candidate.score, best.score)) {
      best = candidate;
    }
  }
  return best?.uci ?? null;
}

function isGreater(a: readonly number[], b: readonly number[]): boolean {
  const index = a.findIndex((value, i) => value !== b[i]);
  return index >= 0 && a[index]! > b[index]!;
}

/**
 * A deterministic king-survival defender. In order: never allow mate in one if avoidable,
 * take an undefended piece, stay out of reach of the mating pieces, and head for the centre.
 * Returns a UCI move, or null when there is no legal move.
 */
export function chooseFallbackDefenderMove(fen: string): string | null {
  const chess = new Chess(fen);
  const defender = chess.turn();
  const attacker = other(defender);

  return bestMove(orderedMoves(chess), (move) => {
    const after = new Chess(move.after);
    const king = kingSquare(after, defender);
    const attackerKing = kingSquare(after, attacker);
    const hanging =
      move.captured && !after.isAttacked(move.to, attacker) ? PIECE_VALUES[move.captured] : 0;
    const adjacentPieces = SQUARES.filter((square) => {
      const piece = after.get(square);
      return piece?.color === attacker && piece.type !== 'k' && kingDistance(king, square) === 1;
    }).length;
    return [
      canMateNow(after) ? 0 : 1,
      hanging,
      -adjacentPieces,
      edgeDistance(king),
      cornerDistance(king),
      kingDistance(king, attackerKing),
    ];
  });
}

/** How many squares the defending king can still walk to without crossing an attacked one. */
function kingRoom(fen: string, defender: Color): number {
  const board = new Chess(fen);
  const attacker = other(defender);
  const king = kingSquare(board, defender);
  // Lifted off the board so it cannot shield squares behind itself from sliding pieces.
  board.remove(king);
  const reached = new Set<Square>([king]);
  for (const from of reached) {
    for (const to of SQUARES) {
      if (
        !reached.has(to) &&
        kingDistance(from, to) === 1 &&
        board.get(to)?.color !== attacker &&
        !board.isAttacked(to, attacker)
      ) {
        reached.add(to);
      }
    }
  }
  return reached.size - 1;
}

/** Whether every reply to the position allows an immediate checkmate. */
function forcesMate(chess: Chess): boolean {
  const replies = chess.moves({ verbose: true });
  return replies.length > 0 && replies.every((reply) => canMateNow(new Chess(reply.after)));
}

/**
 * A deterministic mating-side suggestion: mate at once, or else a safe move (no draw, no
 * piece left to be captured) that forces mate, reaches a position new to this attempt,
 * shrinks the defending king's room, drives it to the edge or brings the attacking king
 * closer. A move completing a threefold repetition (per `positionCounts`) counts as a draw.
 * It is a heuristic, not a solver. Returns a UCI move, or null when there is no legal move.
 */
export function chooseFallbackHintMove(
  fen: string,
  positionCounts?: Readonly<Record<string, number>>,
): string | null {
  const chess = new Chess(fen);
  const attacker = chess.turn();
  const defender = other(attacker);
  const moves = orderedMoves(chess);
  const mate = moves.find((move) => move.san.endsWith('#'));
  if (mate) return mate.lan;

  return bestMove(moves, (move) => {
    const after = new Chess(move.after);
    const seen = positionCounts?.[positionKey(move.after)] ?? 0;
    const draws =
      seen >= 2 ||
      after.isStalemate() ||
      after.isInsufficientMaterial() ||
      after.isDrawByFiftyMoves();
    const losesPiece = after.moves({ verbose: true }).some((reply) => reply.captured);
    if (draws || losesPiece) {
      return [0, draws ? 0 : 1];
    }
    const king = kingSquare(after, defender);
    const ownKing = kingSquare(after, attacker);
    const [file, rank] = coordinates(king);
    const [ownFile, ownRank] = coordinates(ownKing);
    return [
      1,
      forcesMate(after) ? 1 : 0,
      seen === 0 ? 1 : 0,
      -kingRoom(move.after, defender),
      -edgeDistance(king),
      -kingDistance(ownKing, king),
      -(Math.abs(ownFile - file) + Math.abs(ownRank - rank)),
      move.promotion === 'q' ? 1 : 0,
    ];
  });
}

/** The fallback for `role`; without one, the side with less material is defending. */
function chooseFallbackMove(
  fen: string,
  { role, positionCounts }: LiveDrillQueryOptions,
): string | null {
  if (role === 'defender') return chooseFallbackDefenderMove(fen);
  if (role === 'hint') return chooseFallbackHintMove(fen, positionCounts);
  const chess = new Chess(fen);
  let balance = 0;
  for (const piece of chess.board().flat()) {
    if (piece) balance += (piece.color === chess.turn() ? 1 : -1) * PIECE_VALUES[piece.type];
  }
  return balance < 0
    ? chooseFallbackDefenderMove(fen)
    : chooseFallbackHintMove(fen, positionCounts);
}

/** The recommendation shown by the Piece and Move tiers, or null if `uci` is illegal. */
export function resolveLiveDrillHintFromUci(
  fen: string,
  uci: string,
): CheckmateDrillLiveHint | null {
  const parsed = parseUciMove(uci);
  if (!parsed) return null;
  try {
    const move = new Chess(fen).move(parsed);
    return {
      uci,
      san: move.san,
      from: move.from as Key,
      to: move.to as Key,
      piece: PIECE_NAMES[move.piece],
    };
  } catch {
    return null;
  }
}

/** Whether the legal move `uci` would bring up a position for the third time. */
function completesRepetition(
  fen: string,
  uci: string,
  positionCounts: Readonly<Record<string, number>>,
): boolean {
  const after = new Chess(fen).move(parseUciMove(uci)!).after;
  return (positionCounts[positionKey(after)] ?? 0) >= 2;
}

/**
 * The best UCI move for the side to move: the defender's reply or the player's hint.
 * Uses full-strength Stockfish, falling back to the deterministic choice for `role` when
 * there is no engine or it fails. Unless defending, it takes the highest-ranked engine move
 * that does not complete a threefold repetition, or else the fallback. A bare `AbortSignal`
 * may be passed instead of options. Aborting the signal stops the search and resolves with null.
 */
export async function queryLiveDrillBestMove(
  engine: EngineAdapter | null,
  fen: string,
  signalOrOptions?: AbortSignal | LiveDrillQueryOptions,
): Promise<string | null> {
  const options: LiveDrillQueryOptions =
    signalOrOptions && 'aborted' in signalOrOptions
      ? { signal: signalOrOptions }
      : (signalOrOptions ?? {});
  const { signal, role, positionCounts = {} } = options;
  const defending = role === 'defender';
  if (signal?.aborted) return null;
  if (engine) {
    const stop = () => engine.stop();
    signal?.addEventListener('abort', stop, { once: true });
    try {
      const lines = await engine.analyze(fen, {
        depth: LIVE_SEARCH_DEPTH,
        movetime: LIVE_SEARCH_MOVETIME_MS,
        multiPv: defending ? 1 : LIVE_HINT_MULTI_PV,
        uciOptions: { UCI_LimitStrength: false, 'Skill Level': 20 },
      });
      const uci = lines
        .map((line) => line.pv[0])
        .find(
          (move) =>
            move !== undefined &&
            resolveLiveDrillHintFromUci(fen, move) !== null &&
            (defending || !completesRepetition(fen, move, positionCounts)),
        );
      if (!signal?.aborted && uci) {
        return uci;
      }
    } catch {
      // A crashed or disposed engine falls through to the deterministic choice.
    } finally {
      signal?.removeEventListener('abort', stop);
    }
  }
  return signal?.aborted ? null : chooseFallbackMove(fen, options);
}

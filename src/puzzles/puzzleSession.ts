import { Chess, type Move } from 'chess.js';
import type { Key } from 'chessground/types';
import type {
  BoardArrow,
  BoardSquareHighlight,
  PuzzleAttemptOutcome,
  PuzzleAttemptResult,
  PuzzleStats,
  Side,
} from '../domain';
import type { StorageRepository } from '../storage';
import { getPrimaryTheme, PUZZLE_THEME_INFO } from './themes';
import type { Puzzle, PuzzleTheme } from './types';

/**
 * - `playing`: waiting for the player's move.
 * - `opponentToMove`: the player found the right move; the opponent's reply is pending.
 * - `solved`: the solution line (or an alternate checkmate) is complete.
 */
export type PuzzleSessionStatus = 'playing' | 'opponentToMove' | 'solved';

/** 0 = no hint; 1 = concept; 2 = piece; 3 = move. */
export type HintTier = 0 | 1 | 2 | 3;

export const HINT_TIER_NAMES = ['concept', 'piece', 'move'] as const;
export type HintTierName = (typeof HINT_TIER_NAMES)[number];

export type MoveVerdict = 'correct' | 'wrong' | 'illegal';

export interface PlayedPuzzleMove {
  uci: string;
  san: string;
  by: 'player' | 'opponent';
}

export interface PuzzleSession {
  puzzle: Puzzle;
  playerColor: Side;
  /** Current position, after every move played so far. */
  fen: string;
  /** Index into `puzzle.moves` of the next solution move. */
  cursor: number;
  status: PuzzleSessionStatus;
  /** Highest Hint Ladder tier revealed for the current solution move. */
  hintTier: HintTier;
  /** True once any Hint Ladder tier has been used during this attempt. */
  assisted: boolean;
  /** True once the player has played a wrong move during this attempt. */
  failed: boolean;
  lastVerdict: MoveVerdict | null;
  lastMove: [Key, Key] | null;
  history: PlayedPuzzleMove[];
}

/** A position in a Puzzle attempt's history, for stepping back through played moves. */
export interface PuzzleHistoryPosition {
  fen: string;
  lastMove?: [Key, Key];
}

/** Positions for ply `0` (the Puzzle start) through ply `session.history.length`. */
export function getPuzzleHistoryPositions(session: PuzzleSession): PuzzleHistoryPosition[] {
  const chess = new Chess(session.puzzle.fen);
  const positions: PuzzleHistoryPosition[] = [{ fen: chess.fen() }];
  for (const move of session.history) {
    chess.move({
      from: move.uci.slice(0, 2),
      to: move.uci.slice(2, 4),
      promotion: move.uci[4],
    });
    positions.push({
      fen: chess.fen(),
      lastMove: [move.uci.slice(0, 2) as Key, move.uci.slice(2, 4) as Key],
    });
  }
  return positions;
}

export interface PuzzleHint {
  tier: HintTier;
  theme: PuzzleTheme | null;
  /** Tier 1: theme cue that names no piece or square. */
  concept: string | null;
  /** Tier 2: source square of the piece to move. */
  square: Key | null;
  /** Tier 3: the exact solution move. */
  arrow: BoardArrow | null;
  san: string | null;
}

function parseUci(uci: string): { from: Key; to: Key; promotion?: string } {
  return {
    from: uci.slice(0, 2) as Key,
    to: uci.slice(2, 4) as Key,
    ...(uci.length > 4 ? { promotion: uci[4] } : {}),
  };
}

function toUci(move: Move): string {
  return `${move.from}${move.to}${move.promotion ?? ''}`;
}

/** Plays a UCI move, returning null when it is illegal in `fen`. */
function tryMove(fen: string, uci: string): { chess: Chess; move: Move } | null {
  const chess = new Chess(fen);
  try {
    const move = chess.move(parseUci(uci));
    return { chess, move };
  } catch {
    return null;
  }
}

/**
 * Starts a Puzzle attempt: plays the opponent's setup move (the first UCI move in
 * Lichess format) and orients the player to the side now on move.
 */
export function createPuzzleSession(puzzle: Puzzle): PuzzleSession {
  const setup = puzzle.moves[0];
  if (!setup) {
    throw new Error(`Puzzle ${puzzle.id} has no moves`);
  }
  const played = tryMove(puzzle.fen, setup);
  if (!played) {
    throw new Error(`Puzzle ${puzzle.id}: illegal setup move ${setup}`);
  }
  return {
    puzzle,
    playerColor: played.chess.turn() === 'w' ? 'white' : 'black',
    fen: played.chess.fen(),
    cursor: 1,
    status: puzzle.moves.length > 1 ? 'playing' : 'solved',
    hintTier: 0,
    assisted: false,
    failed: false,
    lastVerdict: null,
    lastMove: [played.move.from as Key, played.move.to as Key],
    history: [{ uci: setup, san: played.move.san, by: 'opponent' }],
  };
}

/**
 * Validates the player's move. The expected solution move is accepted, and so is any
 * other legal move that delivers immediate checkmate. A wrong move is not applied to
 * the board, but marks the attempt as failed.
 */
export function submitPuzzleMove(session: PuzzleSession, uci: string): PuzzleSession {
  if (session.status !== 'playing') {
    return session;
  }
  const played = tryMove(session.fen, uci);
  if (!played) {
    return { ...session, lastVerdict: 'illegal' };
  }
  const expected = session.puzzle.moves[session.cursor];
  const isExpected = expected !== undefined && toUci(played.move) === expected;
  const isMate = played.chess.isCheckmate();
  if (!isExpected && !isMate) {
    return { ...session, failed: true, lastVerdict: 'wrong' };
  }

  const cursor = session.cursor + 1;
  const solved = isMate || cursor >= session.puzzle.moves.length;
  return {
    ...session,
    fen: played.chess.fen(),
    cursor,
    status: solved ? 'solved' : 'opponentToMove',
    hintTier: 0,
    lastVerdict: 'correct',
    lastMove: [played.move.from as Key, played.move.to as Key],
    history: [...session.history, { uci: toUci(played.move), san: played.move.san, by: 'player' }],
  };
}

/** Plays the opponent's scripted reply after a correct player move. */
export function playOpponentReply(session: PuzzleSession): PuzzleSession {
  if (session.status !== 'opponentToMove') {
    return session;
  }
  const reply = session.puzzle.moves[session.cursor];
  if (!reply) {
    return { ...session, status: 'solved' };
  }
  const played = tryMove(session.fen, reply);
  if (!played) {
    throw new Error(`Puzzle ${session.puzzle.id}: illegal solution move ${reply}`);
  }
  const cursor = session.cursor + 1;
  return {
    ...session,
    fen: played.chess.fen(),
    cursor,
    status: cursor >= session.puzzle.moves.length ? 'solved' : 'playing',
    lastMove: [played.move.from as Key, played.move.to as Key],
    history: [...session.history, { uci: reply, san: played.move.san, by: 'opponent' }],
  };
}

/** Climbs one rung of the Hint Ladder (max Tier 3) and marks the attempt as assisted. */
export function requestHint(session: PuzzleSession): PuzzleSession {
  if (session.status !== 'playing' || session.hintTier >= 3) {
    return session;
  }
  return { ...session, hintTier: (session.hintTier + 1) as HintTier, assisted: true };
}

/** Numbered mate themes, indexed by the player moves they promise, minus one. */
const NUMBERED_MATE_THEMES: readonly PuzzleTheme[] = ['mateIn1', 'mateIn2', 'mateIn3'];

/** The theme behind the Concept cue; a numbered mate counts down as the solution advances. */
function getConceptTheme(session: PuzzleSession): PuzzleTheme | null {
  const theme = getPrimaryTheme(session.puzzle.themes);
  if (!theme || !NUMBERED_MATE_THEMES.includes(theme)) return theme;
  const movesLeft = Math.ceil((session.puzzle.moves.length - session.cursor) / 2);
  return NUMBERED_MATE_THEMES[movesLeft - 1] ?? theme;
}

/** Everything the Hint Ladder has revealed so far for the current solution move. */
export function getPuzzleHint(session: PuzzleSession): PuzzleHint {
  const tier = session.hintTier;
  const theme = getConceptTheme(session);
  const expected = session.puzzle.moves[session.cursor];
  const target = expected && session.status === 'playing' ? tryMove(session.fen, expected) : null;
  return {
    tier,
    theme,
    concept:
      tier >= 1
        ? theme
          ? `${PUZZLE_THEME_INFO[theme].label}: ${PUZZLE_THEME_INFO[theme].concept}`
          : 'Look for the most forcing move: checks, captures, then threats.'
        : null,
    square: tier >= 2 && target ? (target.move.from as Key) : null,
    arrow:
      tier >= 3 && target
        ? { orig: target.move.from as Key, dest: target.move.to as Key, brush: 'green' }
        : null,
    san: tier >= 3 && target ? target.move.san : null,
  };
}

/** Board decorations for the revealed Hint Ladder tiers. */
export function getHintShapes(hint: PuzzleHint): {
  arrows: BoardArrow[];
  highlights: BoardSquareHighlight[];
} {
  return {
    arrows: hint.arrow ? [hint.arrow] : [],
    highlights: hint.square && !hint.arrow ? [{ square: hint.square, brush: 'blue' }] : [],
  };
}

/**
 * The attempt's result once it is decided: `failed` as soon as a wrong move is played,
 * otherwise `assisted` or `clean` when the Puzzle is solved. Null while undecided.
 */
export function getAttemptResult(session: PuzzleSession): PuzzleAttemptResult | null {
  if (session.failed) return 'failed';
  if (session.status !== 'solved') return null;
  return session.assisted ? 'assisted' : 'clean';
}

/** Persists the decided attempt result via StorageRepository; returns null if undecided. */
export async function recordPuzzleOutcome(
  storage: StorageRepository,
  session: PuzzleSession,
  timestamp?: string,
): Promise<PuzzleStats | null> {
  const result = getAttemptResult(session);
  if (!result) return null;
  const outcome: PuzzleAttemptOutcome = {
    puzzleId: session.puzzle.id,
    result,
    ...(timestamp ? { timestamp } : {}),
  };
  return storage.recordPuzzleAttempt(outcome);
}

import type { Key } from 'chessground/types';
import {
  STARTING_FEN,
  type BoardArrow,
  type BoardSquareHighlight,
  type OpeningProgress,
  type Side,
} from '../domain';
import type { StorageRepository } from '../storage';
import { markLineDrilled } from './progress';
import { replayOpeningMoves, type SessionPly } from './session';
import type { OpeningCourse } from './types';

/** 0 = no hint; 1 = highlight the piece to move; 2 = arrow for the exact move. */
export type DrillHintTier = 0 | 1 | 2;

export type DrillVerdict = 'correct' | 'wrong';

/**
 * Immutable Drill Mode state for one Line. The player plays the course's side from
 * memory; every opponent move (including White's first move in a Black course) is
 * played automatically, so `ply` always points at a player move until the Line ends.
 */
export interface DrillSession {
  courseId: string;
  lineId: string;
  playerSide: Side;
  plies: SessionPly[];
  /** Number of Line moves already on the board. */
  ply: number;
  hintTier: DrillHintTier;
  /** Wrong moves played during this run of the Line. */
  mistakes: number;
  /** True once any hint was revealed during this run of the Line. */
  assisted: boolean;
  lastVerdict: DrillVerdict | null;
  /** SAN of the last rejected move, for feedback. */
  rejectedSan: string | null;
}

export interface DrillSessionView {
  fen: string;
  orientation: Side;
  lastMove?: [Key, Key];
  /** Number of player moves in the Line, and how many have been played. */
  playerMovesTotal: number;
  playerMovesPlayed: number;
  isComplete: boolean;
  /** The explanation of the player's last correct move (reinforcement after recall). */
  explanation: string | null;
  arrows: BoardArrow[];
  highlights: BoardSquareHighlight[];
}

function sideToMove(ply: number): Side {
  return ply % 2 === 0 ? 'white' : 'black';
}

/** Plays opponent moves until it is the player's turn or the Line ends. */
function autoPlayOpponent(session: DrillSession): DrillSession {
  let ply = session.ply;
  while (ply < session.plies.length && sideToMove(ply) !== session.playerSide) {
    ply += 1;
  }
  return ply === session.ply ? session : { ...session, ply };
}

export function createDrillSession(course: OpeningCourse, lineId: string): DrillSession {
  const line = course.lines.find((candidate) => candidate.id === lineId);
  if (!line) {
    throw new Error(`Opening Course "${course.id}" has no Line "${lineId}"`);
  }
  return autoPlayOpponent({
    courseId: course.id,
    lineId,
    playerSide: course.side,
    plies: replayOpeningMoves(line.moves),
    ply: 0,
    hintTier: 0,
    mistakes: 0,
    assisted: false,
    lastVerdict: null,
    rejectedSan: null,
  });
}

export function isDrillComplete(session: DrillSession): boolean {
  return session.ply >= session.plies.length;
}

/**
 * Checks the player's move (SAN, as produced by chess.js) against the Line. A correct
 * move advances and auto-plays the opponent's reply; a wrong move leaves the board
 * unchanged and records the mistake so the player can retry.
 */
export function submitDrillMove(session: DrillSession, san: string): DrillSession {
  const expected = session.plies[session.ply];
  if (!expected) {
    return session;
  }
  if (san !== expected.san) {
    return {
      ...session,
      mistakes: session.mistakes + 1,
      lastVerdict: 'wrong',
      rejectedSan: san,
    };
  }
  return autoPlayOpponent({
    ...session,
    ply: session.ply + 1,
    hintTier: 0,
    lastVerdict: 'correct',
    rejectedSan: null,
  });
}

/** Reveals the next hint: first the piece to move, then the exact move. */
export function requestDrillHint(session: DrillSession): DrillSession {
  if (isDrillComplete(session) || session.hintTier >= 2) {
    return session;
  }
  return { ...session, hintTier: (session.hintTier + 1) as DrillHintTier, assisted: true };
}

/** Clears wrong-move feedback so the player can try the same move again. */
export function retryDrillMove(session: DrillSession): DrillSession {
  return session.lastVerdict === 'wrong'
    ? { ...session, lastVerdict: null, rejectedSan: null }
    : session;
}

/** Starts the Line over from the first move. */
export function restartDrill(session: DrillSession): DrillSession {
  return autoPlayOpponent({
    ...session,
    ply: 0,
    hintTier: 0,
    mistakes: 0,
    assisted: false,
    lastVerdict: null,
    rejectedSan: null,
  });
}

export function getDrillView(session: DrillSession): DrillSessionView {
  const current = session.ply > 0 ? session.plies[session.ply - 1] : undefined;
  const expected = session.plies[session.ply];
  const playerPlies = session.plies.filter((_, index) => sideToMove(index) === session.playerSide);
  const playerMovesPlayed = session.plies
    .slice(0, session.ply)
    .filter((_, index) => sideToMove(index) === session.playerSide).length;
  const lastPlayerPly = [...session.plies.slice(0, session.ply).entries()]
    .reverse()
    .find(([index]) => sideToMove(index) === session.playerSide)?.[1];

  return {
    fen: current?.fen ?? STARTING_FEN,
    orientation: session.playerSide,
    lastMove: current ? [current.from, current.to] : undefined,
    playerMovesTotal: playerPlies.length,
    playerMovesPlayed,
    isComplete: isDrillComplete(session),
    explanation: lastPlayerPly?.explanation ?? null,
    arrows:
      expected && session.hintTier >= 2
        ? [{ orig: expected.from, dest: expected.to, brush: 'green' }]
        : [],
    highlights:
      expected && session.hintTier === 1 ? [{ square: expected.from, brush: 'blue' }] : [],
  };
}

/** Persists a completed drill run as a drilled Line; returns null if the Line is unfinished. */
export async function recordDrillCompletion(
  storage: StorageRepository,
  session: DrillSession,
): Promise<OpeningProgress | null> {
  if (!isDrillComplete(session)) {
    return null;
  }
  return markLineDrilled(storage, session.courseId, session.lineId);
}

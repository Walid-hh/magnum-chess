import { Chess } from 'chess.js';
import type { Key } from 'chessground/types';
import type { NavigationDirection } from '../components/board/boardLogic';
import { STARTING_FEN, type BoardArrow, type BoardSquareHighlight } from '../domain';
import type { OpeningCourse } from './types';

/** What a Learn Mode session steps through: one of the course's Lines, or its Model Game. */
export type OpeningSessionSource = { kind: 'line'; lineId: string } | { kind: 'model-game' };

export interface SessionPly {
  san: string;
  from: Key;
  to: Key;
  fen: string;
  explanation: string | null;
  arrows: BoardArrow[];
  highlights: BoardSquareHighlight[];
}

/** Immutable Learn Mode state. `ply` 0 is the starting position; `ply` N is after the Nth move. */
export interface OpeningSession {
  courseId: string;
  source: OpeningSessionSource;
  plies: SessionPly[];
  ply: number;
}

export interface OpeningSessionView {
  fen: string;
  ply: number;
  totalPlies: number;
  /** e.g. "3." or "3…" for the move just played; null at the starting position. */
  moveLabel: string | null;
  san: string | null;
  explanation: string | null;
  arrows: BoardArrow[];
  highlights: BoardSquareHighlight[];
  lastMove?: [Key, Key];
  isAtStart: boolean;
  isAtEnd: boolean;
  /** Movetext up to and including the current ply, for handoffs to Analysis / Bots. */
  pgn: string;
}

export class IllegalOpeningMoveError extends Error {
  constructor(
    readonly san: string,
    readonly plyIndex: number,
    readonly fen: string,
  ) {
    super(`Illegal move "${san}" at ply ${plyIndex + 1} (${fen})`);
    this.name = 'IllegalOpeningMoveError';
  }
}

interface AnnotatedSan {
  san: string;
  explanation?: string | null;
  arrows?: BoardArrow[];
  highlights?: BoardSquareHighlight[];
}

/** Replays SAN moves from the initial position, throwing on the first illegal move. */
export function replayOpeningMoves(moves: readonly AnnotatedSan[]): SessionPly[] {
  const chess = new Chess();
  return moves.map((move, index) => {
    let played;
    try {
      played = chess.move(move.san);
    } catch {
      throw new IllegalOpeningMoveError(move.san, index, chess.fen());
    }
    return {
      san: played.san,
      from: played.from as Key,
      to: played.to as Key,
      fen: chess.fen(),
      explanation: move.explanation ?? null,
      arrows: move.arrows ?? [],
      highlights: move.highlights ?? [],
    };
  });
}

export function moveLabel(plyIndex: number): string {
  const number = Math.floor(plyIndex / 2) + 1;
  return plyIndex % 2 === 0 ? `${number}.` : `${number}…`;
}

export function formatMovetext(sans: readonly string[]): string {
  return sans
    .map((san, index) => (index % 2 === 0 ? `${Math.floor(index / 2) + 1}. ${san}` : san))
    .join(' ');
}

export function createOpeningSession(
  course: OpeningCourse,
  source: OpeningSessionSource = { kind: 'line', lineId: course.lines[0]?.id ?? '' },
): OpeningSession {
  if (source.kind === 'model-game') {
    const plies = replayOpeningMoves(
      course.modelGame.moves.map((move) => ({ ...move, explanation: move.comment })),
    );
    return { courseId: course.id, source, plies, ply: 0 };
  }
  const line = course.lines.find((candidate) => candidate.id === source.lineId);
  if (!line) {
    throw new Error(`Opening Course "${course.id}" has no Line "${source.lineId}"`);
  }
  return { courseId: course.id, source, plies: replayOpeningMoves(line.moves), ply: 0 };
}

export function goToPly(session: OpeningSession, ply: number): OpeningSession {
  const clamped = Math.min(Math.max(0, Math.trunc(ply)), session.plies.length);
  return clamped === session.ply ? session : { ...session, ply: clamped };
}

export function navigateSession(
  session: OpeningSession,
  direction: NavigationDirection,
): OpeningSession {
  switch (direction) {
    case 'prev':
      return goToPly(session, session.ply - 1);
    case 'next':
      return goToPly(session, session.ply + 1);
    case 'start':
      return goToPly(session, 0);
    case 'end':
      return goToPly(session, session.plies.length);
  }
}

/** A Line counts as learned once Learn Mode has stepped through to its final move. */
export function isLineCompleted(session: OpeningSession): boolean {
  return session.source.kind === 'line' && session.ply === session.plies.length;
}

export function getSessionView(session: OpeningSession): OpeningSessionView {
  const current = session.ply > 0 ? session.plies[session.ply - 1] : undefined;
  return {
    fen: current?.fen ?? STARTING_FEN,
    ply: session.ply,
    totalPlies: session.plies.length,
    moveLabel: current ? moveLabel(session.ply - 1) : null,
    san: current?.san ?? null,
    explanation: current?.explanation ?? null,
    arrows: current?.arrows ?? [],
    highlights: current?.highlights ?? [],
    lastMove: current ? [current.from, current.to] : undefined,
    isAtStart: session.ply === 0,
    isAtEnd: session.ply === session.plies.length,
    pgn: formatMovetext(session.plies.slice(0, session.ply).map((p) => p.san)),
  };
}

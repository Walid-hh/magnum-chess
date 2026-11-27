import { Chess } from 'chess.js';
import type { Key } from 'chessground/types';
import type { BoardArrow, BoardSquareHighlight } from '../domain';
import type { CheckmateMoveStep, CheckmatePattern } from './types';

/** One move of a replayed line and the position it produces. */
export interface CheckmateLinePly {
  san: string;
  from: Key;
  to: Key;
  fen: string;
  isCheckmate: boolean;
}

/** A position on a Learn Mode timeline, with the notes for the move that reached it. */
export interface CheckmateTimelinePosition {
  fen: string;
  lastMove?: [Key, Key];
  san?: string;
  explanation: string;
  details?: string;
  arrows?: BoardArrow[];
  highlights?: BoardSquareHighlight[];
  isCheckmate: boolean;
}

/** `positions[0]` is the starting position; `positions[N]` is after the Nth move. */
export interface CheckmateTimeline {
  positions: CheckmateTimelinePosition[];
}

/** Replays SAN moves from `startFen` (default: initial position), throwing on an illegal move. */
export function replayCheckmateLine(
  startFen: string | undefined,
  sans: readonly string[],
): { startFen: string; plies: CheckmateLinePly[] } {
  const chess = new Chess(startFen);
  const start = chess.fen();
  const plies = sans.map((san, index): CheckmateLinePly => {
    let played;
    try {
      played = chess.move(san);
    } catch {
      throw new Error(`Illegal move "${san}" at ply ${index + 1} (${chess.fen()})`);
    }
    return {
      san: played.san,
      from: played.from as Key,
      to: played.to as Key,
      fen: chess.fen(),
      isCheckmate: chess.isCheckmate(),
    };
  });
  return { startFen: start, plies };
}

function buildTimeline(
  startFen: string | undefined,
  summary: string,
  moves: ReadonlyArray<Omit<CheckmateMoveStep, 'explanation'> & { explanation?: string }>,
): CheckmateTimeline {
  const line = replayCheckmateLine(
    startFen,
    moves.map((move) => move.san),
  );
  return {
    positions: [
      { fen: line.startFen, explanation: summary, isCheckmate: false },
      ...line.plies.map((ply, index): CheckmateTimelinePosition => {
        const { explanation, details, arrows, highlights } = moves[index]!;
        return {
          fen: ply.fen,
          lastMove: [ply.from, ply.to],
          san: ply.san,
          explanation: explanation ?? '',
          ...(details ? { details } : {}),
          ...(arrows ? { arrows } : {}),
          ...(highlights ? { highlights } : {}),
          isCheckmate: ply.isCheckmate,
        };
      }),
    ],
  };
}

/** The Learn Mode walkthrough as steppable positions. */
export function buildWalkthroughTimeline(pattern: CheckmatePattern): CheckmateTimeline {
  const { startFen, summary, moves } = pattern.walkthrough;
  return buildTimeline(startFen, summary, moves);
}

/** The Model Game as steppable positions, or null when the pattern has none. */
export function buildModelGameTimeline(pattern: CheckmatePattern): CheckmateTimeline | null {
  const game = pattern.modelGame;
  if (!game) {
    return null;
  }
  return buildTimeline(
    game.startFen,
    game.summary,
    game.moves.map(({ comment, ...move }) => ({ ...move, explanation: comment })),
  );
}

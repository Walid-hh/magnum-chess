import { Chess } from 'chess.js';
import type { Side } from '../domain';
import { arrows, highlights } from '../openings/authoring';
import { replayCheckmateLine } from './session';
import {
  isLiveCheckmateDrillExercise,
  type CheckmateDrillExercise,
  type CheckmateMoveStep,
  type CheckmatePattern,
  type CheckmateThumbnail,
  type CheckmateWalkthrough,
  type LiveCheckmateDrillExercise,
  type ScriptedCheckmateDrillExercise,
} from './types';

/** Compact authoring helpers for static Checkmate Pattern content. */

export { arrows, highlights, modelGameMoves } from '../openings/authoring';

/**
 * Author one walkthrough move, with the same arrow and highlight shorthand as Opening
 * Courses: `mateStep('Re8#', 'Back-rank mate.', 'e8g8:r', 'g8:r f7', 'Longer note.')`.
 */
export function mateStep(
  san: string,
  explanation: string,
  arrowSpec?: string,
  highlightSpec?: string,
  details?: string,
): CheckmateMoveStep {
  return {
    san,
    explanation,
    ...(details ? { details } : {}),
    ...(arrowSpec ? { arrows: arrows(arrowSpec) } : {}),
    ...(highlightSpec ? { highlights: highlights(highlightSpec) } : {}),
  };
}

/** Replays a line, throwing unless every SAN is canonical and the last move is checkmate. */
function verifyMateLine(startFen: string | undefined, sans: readonly string[], label: string) {
  const { plies } = replayCheckmateLine(startFen, sans);
  plies.forEach((ply, index) => {
    if (ply.san !== sans[index]) {
      throw new Error(`${label}: write "${sans[index]}" as "${ply.san}"`);
    }
  });
  const last = plies.at(-1);
  if (!last?.isCheckmate) {
    throw new Error(`${label} does not end in checkmate`);
  }
  return { plies, last };
}

function sideToMove(fen: string): Side {
  return new Chess(fen).turn() === 'w' ? 'white' : 'black';
}

/** The Catalog thumbnail: the final, mating position of a walkthrough. */
export function mateThumbnail(
  walkthrough: CheckmateWalkthrough,
  caption: string,
): CheckmateThumbnail {
  const { last } = verifyMateLine(
    walkthrough.startFen,
    walkthrough.moves.map(({ san }) => san),
    `Thumbnail "${caption}"`,
  );
  return { fen: last.fen, lastMove: [last.from, last.to], caption };
}

function canMateNow(fen: string): boolean {
  return new Chess(fen).moves().some((san) => san.endsWith('#'));
}

/** True when `color` has enough material of its own to force checkmate (Q, R, P, B+B, B+N, or 2+N). */
function hasMatingMaterial(chess: Chess, color: 'w' | 'b'): boolean {
  let knights = 0;
  let lightBishops = 0;
  let darkBishops = 0;
  const board = chess.board();
  for (let rank = 0; rank < 8; rank++) {
    for (let file = 0; file < 8; file++) {
      const piece = board[rank]?.[file];
      if (!piece || piece.color !== color || piece.type === 'k') continue;
      if (piece.type === 'q' || piece.type === 'r' || piece.type === 'p') return true;
      if (piece.type === 'n') knights++;
      if (piece.type === 'b') {
        if ((rank + file) % 2 === 0) lightBishops++;
        else darkBishops++;
      }
    }
  }
  const bishops = lightBishops + darkBishops;
  return (lightBishops > 0 && darkBishops > 0) || (bishops > 0 && knights > 0) || knights >= 2;
}

/** Where the king and rook must stand for each FEN castling right. */
const CASTLING_HOMES = {
  K: { color: 'w', king: 'e1', rook: 'h1' },
  Q: { color: 'w', king: 'e1', rook: 'a1' },
  k: { color: 'b', king: 'e8', rook: 'h8' },
  q: { color: 'b', king: 'e8', rook: 'a8' },
} as const;

/** Throws when the FEN claims a castling right its pieces cannot have. */
function verifyCastlingRights(chess: Chess, fen: string, label: string): void {
  const rights = fen.trim().split(/\s+/)[2] ?? '-';
  for (const [right, { color, king, rook }] of Object.entries(CASTLING_HOMES)) {
    if (!rights.includes(right)) continue;
    const kingPiece = chess.get(king);
    const rookPiece = chess.get(rook);
    if (
      kingPiece?.type !== 'k' ||
      kingPiece.color !== color ||
      rookPiece?.type !== 'r' ||
      rookPiece.color !== color
    ) {
      throw new Error(
        `${label}: castling right "${right}" needs a king on ${king} and a rook on ${rook}`,
      );
    }
  }
}

/** A live start must be a legal, still undecided position with the mating side on move. */
function verifyLiveExercise(exercise: LiveCheckmateDrillExercise, label: string): void {
  const { startFen, side, conceptHint } = exercise;
  const chess = new Chess(startFen);
  verifyCastlingRights(chess, startFen, label);
  if (sideToMove(startFen) !== side) {
    throw new Error(`${label}: ${side} is not on move`);
  }
  const defender = chess.turn() === 'w' ? 'b' : 'w';
  const [defenderKing] = chess.findPiece({ type: 'k', color: defender });
  if (!defenderKing || chess.isAttacked(defenderKing, chess.turn())) {
    throw new Error(`${label}: the side not on move is in check`);
  }
  if (chess.isGameOver()) {
    throw new Error(`${label} starts in a finished position (mate or draw)`);
  }
  if (!hasMatingMaterial(chess, chess.turn())) {
    throw new Error(`${label}: ${side} lacks sufficient mating material`);
  }
  if (!conceptHint.trim()) {
    throw new Error(`${label} needs a concept hint`);
  }
}

function verifyScriptedExercise(exercise: ScriptedCheckmateDrillExercise, label: string): void {
  const { solution, startFen, side } = exercise;
  if (solution.length % 2 === 0) {
    throw new Error(`${label} must end on the player's move`);
  }
  if (sideToMove(startFen) !== side) {
    throw new Error(`${label}: ${side} is not on move`);
  }
  const { plies } = verifyMateLine(startFen, solution, label);
  // Earlier plies reject every other move, so none of them may allow an immediate mate.
  for (let ply = 0; ply < solution.length - 1; ply += 2) {
    if (canMateNow(ply === 0 ? startFen : plies[ply - 1]!.fen)) {
      throw new Error(`${label} has a faster checkmate at ply ${ply + 1}`);
    }
  }
}

function verifyExercise(exercise: CheckmateDrillExercise, label: string): void {
  if (isLiveCheckmateDrillExercise(exercise)) {
    verifyLiveExercise(exercise, label);
  } else {
    verifyScriptedExercise(exercise, label);
  }
}

/**
 * Validates a Checkmate Pattern with chess.js and returns it. Throws on illegal or
 * non-mating content so bad data fails at import time.
 */
export function defineCheckmatePattern(pattern: CheckmatePattern): CheckmatePattern {
  const { id, side, thumbnail, walkthrough, modelGame, drill } = pattern;

  const mated = new Chess(thumbnail.fen);
  if (!mated.isCheckmate() || sideToMove(thumbnail.fen) === side) {
    throw new Error(`${id}: thumbnail must show ${side} delivering checkmate`);
  }
  const { last } = verifyMateLine(
    walkthrough.startFen,
    walkthrough.moves.map(({ san }) => san),
    `${id} walkthrough`,
  );
  if (sideToMove(last.fen) === side) {
    throw new Error(`${id}: walkthrough must end with ${side} delivering checkmate`);
  }
  if (modelGame) {
    verifyMateLine(
      modelGame.startFen,
      modelGame.moves.map(({ san }) => san),
      `${id} Model Game`,
    );
  }
  if (new Set(drill.map((exercise) => exercise.id)).size !== drill.length) {
    throw new Error(`${id}: duplicate exercise id`);
  }
  for (const exercise of drill) {
    verifyExercise(exercise, `${id} exercise "${exercise.id}"`);
  }
  return pattern;
}

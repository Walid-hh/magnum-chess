import { Chess } from 'chess.js';
import type { Side } from '../domain';
import { arrows, highlights } from '../openings/authoring';
import { replayCheckmateLine } from './session';
import type {
  CheckmateDrillExercise,
  CheckmateMoveStep,
  CheckmatePattern,
  CheckmateThumbnail,
  CheckmateWalkthrough,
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

function verifyExercise(exercise: CheckmateDrillExercise, label: string): void {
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

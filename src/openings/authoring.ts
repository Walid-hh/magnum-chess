import { Chess } from 'chess.js';
import type { Key } from 'chessground/types';
import type { BoardArrow, BoardSquareHighlight, BrushColor } from '../domain';
import type { ModelGameMove, MoveBadge, OpeningMoveStep, OpeningThumbnail } from './types';

/**
 * Compact authoring helpers for static Opening Course content.
 *
 * Arrows are written as space-separated `from+to` squares with an optional
 * brush suffix: `"g1f3 c4f7:r"`. Highlights are squares: `"f7:r d5"`.
 * Suffixes: `g` green, `r` red, `b` blue, `y` yellow.
 */

const BRUSHES: Record<string, BrushColor> = { g: 'green', r: 'red', b: 'blue', y: 'yellow' };
const SQUARE = /^[a-h][1-8]$/;

function parseBrush(token: string, suffix: string | undefined, fallback: BrushColor): BrushColor {
  if (suffix === undefined) {
    return fallback;
  }
  const brush = BRUSHES[suffix];
  if (!brush) {
    throw new Error(`Unknown brush "${suffix}" in "${token}"`);
  }
  return brush;
}

function assertSquare(square: string, token: string): Key {
  if (!SQUARE.test(square)) {
    throw new Error(`Invalid square "${square}" in "${token}"`);
  }
  return square as Key;
}

export function arrows(spec: string): BoardArrow[] {
  return spec
    .split(/\s+/)
    .filter(Boolean)
    .map((token) => {
      const [squares = '', suffix] = token.split(':');
      return {
        orig: assertSquare(squares.slice(0, 2), token),
        dest: assertSquare(squares.slice(2), token),
        brush: parseBrush(token, suffix, 'green'),
      };
    });
}

export function highlights(spec: string): BoardSquareHighlight[] {
  return spec
    .split(/\s+/)
    .filter(Boolean)
    .map((token) => {
      const [square = '', suffix] = token.split(':');
      return { square: assertSquare(square, token), brush: parseBrush(token, suffix, 'yellow') };
    });
}

export const MOVE_BADGE_LABELS: Record<MoveBadge, string> = {
  'key-idea': 'Key idea',
  'pawn-break': 'Pawn break',
  'typical-trap': 'Typical trap',
  'critical-defense': 'Critical defense',
  'turning-point': 'Turning point',
};

/** Learn Mode extras for a Line move: the second-layer note, the rejected alternative, a badge. */
export interface StepNotes {
  details?: string;
  whyNot?: string;
  badge?: MoveBadge;
}

/**
 * Author one Line move: `step('Nf3', 'Develops and hits e5.', 'f3e5:r', 'e5')`.
 * Learn Mode notes go last: `step('d4', 'Strikes the centre.', 'd2d4', undefined, { badge: 'pawn-break' })`.
 */
export function step(
  san: string,
  explanation: string,
  arrowSpec?: string,
  highlightSpec?: string,
  notes: StepNotes = {},
): OpeningMoveStep {
  return {
    san,
    explanation,
    ...(notes.details ? { details: notes.details } : {}),
    ...(notes.whyNot ? { whyNot: notes.whyNot } : {}),
    ...(notes.badge ? { badge: notes.badge } : {}),
    ...(arrowSpec ? { arrows: arrows(arrowSpec) } : {}),
    ...(highlightSpec ? { highlights: highlights(highlightSpec) } : {}),
  };
}

/** Numbered movetext without spaces after move numbers: `1.e4 e5 2.Nf3`. */
export function moveSequenceCaption(sans: readonly string[]): string {
  return sans
    .map((san, index) => (index % 2 === 0 ? `${Math.floor(index / 2) + 1}.${san}` : san))
    .join(' ');
}

/**
 * Builds an Opening Course's defining-position thumbnail from SAN moves played from the
 * initial position. Throws on an empty or illegal sequence so bad content fails at import time.
 */
export function courseThumbnail(moves: readonly string[]): OpeningThumbnail {
  if (moves.length === 0) {
    throw new Error('Opening thumbnail needs at least one move');
  }
  const chess = new Chess();
  const sans: string[] = [];
  let lastMove: [Key, Key] | undefined;
  for (const san of moves) {
    let played;
    try {
      played = chess.move(san);
    } catch {
      throw new Error(
        `Illegal thumbnail move "${san}" after ${moveSequenceCaption(sans) || 'start'}`,
      );
    }
    sans.push(played.san);
    lastMove = [played.from as Key, played.to as Key];
  }
  return { fen: chess.fen(), lastMove: lastMove!, caption: moveSequenceCaption(sans) };
}

export type ModelGameAnnotation =
  string | [comment: string, arrowSpec?: string, highlightSpec?: string];

/**
 * Builds Model Game moves from numbered SAN (`"1.e4 e5 2.Nf3 Nc6"`) plus annotations
 * keyed by move label: `"11."` is White's 11th move, `"11..."` is Black's 11th move.
 * Throws if an annotation key does not match a move, so typos fail at import time.
 */
export function modelGameMoves(
  movetext: string,
  annotations: Record<string, ModelGameAnnotation> = {},
): ModelGameMove[] {
  const sans = movetext
    .split(/\s+/)
    .map((token) => token.replace(/^\d+\.(\.\.)?/, ''))
    .filter(Boolean);

  const used = new Set<string>();
  const moves = sans.map((san, index): ModelGameMove => {
    const moveNumber = Math.floor(index / 2) + 1;
    const key = index % 2 === 0 ? `${moveNumber}.` : `${moveNumber}...`;
    const note = annotations[key];
    if (note === undefined) {
      return { san };
    }
    used.add(key);
    const [comment, arrowSpec, highlightSpec] = typeof note === 'string' ? [note] : note;
    return {
      san,
      comment,
      ...(arrowSpec ? { arrows: arrows(arrowSpec) } : {}),
      ...(highlightSpec ? { highlights: highlights(highlightSpec) } : {}),
    };
  });

  const unused = Object.keys(annotations).filter((key) => !used.has(key));
  if (unused.length > 0) {
    throw new Error(`Model Game annotations do not match any move: ${unused.join(', ')}`);
  }
  return moves;
}

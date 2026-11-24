import type { Key } from 'chessground/types';
import type { BoardArrow, BoardSquareHighlight, BrushColor } from '../domain';
import type { ModelGameMove, OpeningMoveStep } from './types';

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

/** Author one Line move: `step('Nf3', 'Develops and hits e5.', 'f3e5:r', 'e5')`. */
export function step(
  san: string,
  explanation: string,
  arrowSpec?: string,
  highlightSpec?: string,
): OpeningMoveStep {
  return {
    san,
    explanation,
    ...(arrowSpec ? { arrows: arrows(arrowSpec) } : {}),
    ...(highlightSpec ? { highlights: highlights(highlightSpec) } : {}),
  };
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

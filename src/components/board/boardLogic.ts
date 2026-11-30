import { Chess, type Square } from 'chess.js';
import type { Key } from 'chessground/types';
import type { BoardOrientation, MoveClassification, PromotionPiece, Side } from '../../domain';
import { soundKindFromMoveFlags, type ChessSoundKind } from '../../lib/sound';

export interface BoardMoveEvent {
  from: Key;
  to: Key;
  san: string;
  uci: string;
  fen: string;
  promotion?: PromotionPiece;
  isCapture: boolean;
  isCheck: boolean;
  isCheckmate: boolean;
  isCastle: boolean;
  isPromotion: boolean;
}

export type NavigationDirection = 'prev' | 'next' | 'start' | 'end';

export function getTurnColor(fen: string): Side {
  try {
    const chess = new Chess(fen);
    return chess.turn() === 'w' ? 'white' : 'black';
  } catch {
    return 'white';
  }
}

export function isKingInCheck(fen: string): boolean {
  try {
    const chess = new Chess(fen);
    return chess.inCheck();
  } catch {
    return false;
  }
}

export function computeLegalDests(fen: string): Map<Key, Key[]> {
  const dests = new Map<Key, Key[]>();
  try {
    const chess = new Chess(fen);
    const moves = chess.moves({ verbose: true });
    for (const move of moves) {
      const from = move.from as Key;
      const to = move.to as Key;
      const existing = dests.get(from);
      if (existing) {
        if (!existing.includes(to)) {
          existing.push(to);
        }
      } else {
        dests.set(from, [to]);
      }
    }
  } catch {
    return new Map();
  }
  return dests;
}

export function isPromotionMove(fen: string, from: Key, to: Key): boolean {
  try {
    const chess = new Chess(fen);
    const piece = chess.get(from as Square);
    if (!piece || piece.type !== 'p') {
      return false;
    }
    const targetRank = to[1];
    if (
      (piece.color === 'w' && targetRank !== '8') ||
      (piece.color === 'b' && targetRank !== '1')
    ) {
      return false;
    }
    const legal = chess.moves({ square: from as Square, verbose: true });
    return legal.some((m) => m.to === to && Boolean(m.promotion));
  } catch {
    return false;
  }
}

export function applyBoardMove(
  fen: string,
  from: Key,
  to: Key,
  promotion?: PromotionPiece,
): BoardMoveEvent | null {
  try {
    const chess = new Chess(fen);
    const move = chess.move({
      from: from as Square,
      to: to as Square,
      ...(promotion ? { promotion } : {}),
    });
    if (!move) {
      return null;
    }
    return {
      from: move.from as Key,
      to: move.to as Key,
      san: move.san,
      uci: `${move.from}${move.to}${move.promotion ?? ''}`,
      fen: chess.fen(),
      ...(move.promotion ? { promotion: move.promotion as PromotionPiece } : {}),
      isCapture: Boolean(move.captured),
      isCheck: chess.inCheck(),
      isCheckmate: chess.isCheckmate(),
      isCastle: move.isKingsideCastle() || move.isQueensideCastle(),
      isPromotion: Boolean(move.promotion),
    };
  } catch {
    return null;
  }
}

/** The cue for a move known only by its SAN; same precedence as `soundKindFromMoveFlags`. */
export function soundKindFromSan(san: string): ChessSoundKind {
  return soundKindFromMoveFlags({
    isCheckmate: san.includes('#'),
    isCheck: san.includes('+'),
    isPromotion: san.includes('='),
    isCastle: san.startsWith('O-O'),
    isCapture: san.includes('x'),
  });
}

export interface DisplaySquare {
  square: Key;
  shade: 'light' | 'dark';
}

/** All 64 squares in on-screen order, top-left to bottom-right, for the given orientation. */
export function getDisplaySquares(orientation: BoardOrientation): DisplaySquare[] {
  const squares: DisplaySquare[] = [];
  for (let rank = 8; rank >= 1; rank -= 1) {
    for (const [fileIndex, file] of [...'abcdefgh'].entries()) {
      squares.push({
        square: `${file}${rank}` as Key,
        shade: (fileIndex + rank) % 2 === 0 ? 'light' : 'dark',
      });
    }
  }
  return orientation === 'white' ? squares : squares.reverse();
}

/** Short glyph shown inside a Move Classification badge. */
export const MOVE_CLASSIFICATION_SYMBOLS: Record<MoveClassification, string> = {
  Book: 'Bk',
  Brilliant: '!!',
  Best: '★',
  Good: '✓',
  Inaccuracy: '?!',
  Mistake: '?',
  Miss: '✕',
  Blunder: '??',
};

/** A Move Classification pinned to a board square, normally the played move's destination. */
export interface BoardClassificationBadge {
  square: Key;
  classification: MoveClassification;
}

/** 1-based cell of a square in an 8×8 CSS grid laid over the board in the given orientation. */
export function squareToGridPosition(
  square: Key,
  orientation: BoardOrientation,
): { gridRow: number; gridColumn: number } {
  const file = 'abcdefgh'.indexOf(square.charAt(0));
  const rank = Number(square.charAt(1));
  return orientation === 'white'
    ? { gridRow: 9 - rank, gridColumn: file + 1 }
    : { gridRow: rank, gridColumn: 8 - file };
}

export function keyToNavigationDirection(key: string): NavigationDirection | null {
  switch (key) {
    case 'ArrowLeft':
      return 'prev';
    case 'ArrowRight':
      return 'next';
    case 'ArrowUp':
    case 'Home':
      return 'start';
    case 'ArrowDown':
    case 'End':
      return 'end';
    default:
      return null;
  }
}

export function resolveNavigationPly(
  currentPly: number,
  maxPly: number,
  key: string,
): number | null {
  const dir = keyToNavigationDirection(key);
  if (!dir) {
    return null;
  }
  const safeMax = Math.max(0, maxPly);
  switch (dir) {
    case 'prev':
      return Math.max(0, currentPly - 1);
    case 'next':
      return Math.min(safeMax, currentPly + 1);
    case 'start':
      return 0;
    case 'end':
      return safeMax;
  }
}

import { useLayoutEffect, useRef } from 'react';
import type { BoardOrientation } from '../../domain';

const FILES = 'abcdefgh';
const PIECE_ROLES: Record<string, string> = {
  p: 'pawn',
  n: 'knight',
  b: 'bishop',
  r: 'rook',
  q: 'queen',
  k: 'king',
};

export interface MiniBoardProps {
  fen: string;
  orientation: BoardOrientation;
  lastMove?: readonly [string, string];
  ariaLabel: string;
}

/** Parse the placement field of a FEN into an 8×8 grid of piece letters (rank 8 first). */
function parsePlacement(fen: string): Array<Array<string | null>> {
  const rows = (fen.split(' ')[0] ?? '').split('/');
  return Array.from({ length: 8 }, (_, rankIndex) => {
    const cells: Array<string | null> = [];
    for (const char of rows[rankIndex] ?? '') {
      if (/\d/.test(char)) cells.push(...Array<null>(Number(char)).fill(null));
      else cells.push(char);
    }
    return Array.from({ length: 8 }, (_, file) => cells[file] ?? null);
  });
}

/**
 * Mounts a Chessground `<piece>` element via DOM so React does not warn on the non-standard tag.
 * Under a `.cg-wrap` ancestor it is drawn with the active Piece Set.
 */
export function CgPiece({
  className,
  hostClassName,
}: {
  className: string;
  hostClassName: string;
}) {
  const hostRef = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let pieceEl = host.firstElementChild;
    if (!pieceEl) {
      pieceEl = document.createElement('piece');
      host.appendChild(pieceEl);
    }
    pieceEl.className = className;
  }, [className]);
  return <span ref={hostRef} className={hostClassName} aria-hidden="true" />;
}

/**
 * A static, non-interactive board drawn from a FEN as a CSS grid — no Chessground
 * instance — for thumbnails such as the Opening Catalog's defining positions.
 */
export function MiniBoard({ fen, orientation, lastMove, ariaLabel }: MiniBoardProps) {
  const grid = parsePlacement(fen);
  const flipped = orientation === 'black';
  const squares = [];
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const rankIndex = flipped ? 7 - row : row;
      const fileIndex = flipped ? 7 - col : col;
      const square = `${FILES[fileIndex]}${8 - rankIndex}`;
      const piece = grid[rankIndex]![fileIndex];
      const dark = (rankIndex + fileIndex) % 2 === 1;
      const isLastMove = lastMove?.includes(square) ?? false;
      squares.push(
        <div
          key={square}
          className={`mini-board-square${dark ? ' dark' : ''}${isLastMove ? ' last-move' : ''}`}
          data-square={square}
          data-last-move={isLastMove ? 'true' : undefined}
        >
          {piece && (
            <CgPiece
              hostClassName="mini-board-piece-host"
              className={`${PIECE_ROLES[piece.toLowerCase()]} ${
                piece === piece.toUpperCase() ? 'white' : 'black'
              }`}
            />
          )}
        </div>,
      );
    }
  }
  return (
    <div
      className="cg-wrap mini-board"
      role="img"
      aria-label={ariaLabel}
      data-orientation={orientation}
    >
      {squares}
    </div>
  );
}

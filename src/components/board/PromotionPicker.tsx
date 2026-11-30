import { useEffect } from 'react';
import type { Key } from 'chessground/types';
import type { BoardOrientation, PromotionPiece, Side } from '../../domain';
import { CgPiece } from './MiniBoard';

interface PromotionOption {
  piece: PromotionPiece;
  label: string;
  /** Chessground piece class, styled by the active Piece Set. */
  role: 'queen' | 'rook' | 'bishop' | 'knight';
}

const PROMOTION_OPTIONS: PromotionOption[] = [
  { piece: 'q', label: 'Queen', role: 'queen' },
  { piece: 'r', label: 'Rook', role: 'rook' },
  { piece: 'b', label: 'Bishop', role: 'bishop' },
  { piece: 'n', label: 'Knight', role: 'knight' },
];

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

export interface PromotionPickerProps {
  color: Side;
  square: Key;
  orientation: BoardOrientation;
  onSelect: (piece: PromotionPiece) => void;
  onCancel: () => void;
}

export function PromotionPicker({
  color,
  square,
  orientation,
  onSelect,
  onCancel,
}: PromotionPickerProps) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onCancel]);

  const fileChar = square[0] ?? 'e';
  const rawFileIndex = Math.max(0, FILES.indexOf(fileChar));
  const columnIndex = orientation === 'white' ? rawFileIndex : 7 - rawFileIndex;
  const fromTop =
    (orientation === 'white' && color === 'white') ||
    (orientation === 'black' && color === 'black');

  const options = fromTop ? PROMOTION_OPTIONS : [...PROMOTION_OPTIONS].reverse();

  return (
    <div
      className="promotion-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Choose promotion piece"
      onClick={onCancel}
    >
      <div
        className="promotion-column"
        data-color={color}
        style={{
          left: `${columnIndex * 12.5}%`,
          top: fromTop ? '0%' : '50%',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {options.map((opt) => (
          <button
            key={opt.piece}
            type="button"
            className="promotion-choice"
            aria-label={`Promote to ${opt.label}`}
            onClick={() => onSelect(opt.piece)}
          >
            <CgPiece hostClassName="cg-wrap promotion-piece" className={`${opt.role} ${color}`} />
          </button>
        ))}
      </div>
    </div>
  );
}

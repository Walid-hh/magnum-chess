import { useState } from 'react';
import { CgPiece } from '../../components/board/MiniBoard';
import type { Side } from '../../domain';
import type { AnalysisPlayerInfo, CapturedPieceType, SideMaterialSummary } from './playerBarLogic';

/** Filled glyphs for both colours; U+FE0E keeps them as text rather than emoji. */
const PIECE_GLYPHS: Record<CapturedPieceType, string> = {
  p: '♟︎',
  n: '♞︎',
  b: '♝︎',
  r: '♜︎',
  q: '♛︎',
};

const PIECE_NAMES: Record<CapturedPieceType, string> = {
  p: 'pawn',
  n: 'knight',
  b: 'bishop',
  r: 'rook',
  q: 'queen',
};

const PIECE_ORDER = Object.keys(PIECE_GLYPHS) as CapturedPieceType[];

/** The active Piece Set's King, on a neutral chip, shown for a player without a name. */
function AnonymousKing({ side, label }: { side: Side; label: string }) {
  return (
    <span className="player-bar-king" data-king={side} role="img" aria-label={label}>
      <CgPiece hostClassName="cg-wrap player-bar-king-art" className={`king ${side}`} />
    </span>
  );
}

function describeCaptured(captured: CapturedPieceType[], side: Side): string {
  const color = side === 'white' ? 'black' : 'white';
  const parts = PIECE_ORDER.flatMap((type) => {
    const count = captured.filter((piece) => piece === type).length;
    return count ? `${count} ${PIECE_NAMES[type]}${count > 1 ? 's' : ''}` : [];
  });
  return `Captured ${color} pieces: ${parts.join(', ')}`;
}

export interface PlayerBarProps {
  player: AnalysisPlayerInfo;
  material: SideMaterialSummary;
  position: 'top' | 'bottom';
}

/** Compact two-line bar: avatar, identity, then captured pieces and material lead. */
export function PlayerBar({ player, material, position }: PlayerBarProps) {
  // Remembering which URL failed means a new URL gets its own attempt without an effect.
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const capturedColor: Side = player.side === 'white' ? 'black' : 'white';

  return (
    <div className="player-bar" data-side={player.side} data-position={position}>
      <div className="player-bar-avatar">
        {player.avatarUrl && failedUrl !== player.avatarUrl ? (
          <img
            key={player.avatarUrl}
            className="player-bar-avatar-img"
            src={player.avatarUrl}
            alt={`${player.name} avatar`}
            onError={() => setFailedUrl(player.avatarUrl ?? null)}
          />
        ) : player.isAnonymous ? (
          <AnonymousKing side={player.side} label={`${player.name} king`} />
        ) : (
          <span
            className="player-bar-monogram"
            style={{ backgroundColor: player.monogramBg }}
            aria-hidden="true"
          >
            {player.monogram}
          </span>
        )}
      </div>
      <div className="player-bar-meta">
        <div className="player-bar-identity">
          {player.title && <span className="player-bar-title">{player.title}</span>}
          <span className="player-bar-name" title={player.name}>
            {player.name}
          </span>
          {player.rating && <span className="player-bar-rating">({player.rating})</span>}
        </div>
        {/* The reserved height keeps the bar from jumping on the first capture. */}
        <div className="player-bar-material" style={{ minHeight: 18 }}>
          {material.captured.length > 0 && (
            <span
              className="player-bar-captured"
              data-piece-color={capturedColor}
              role="img"
              aria-label={describeCaptured(material.captured, player.side)}
            >
              {PIECE_ORDER.map((type) => {
                const count = material.captured.filter((piece) => piece === type).length;
                return count ? (
                  <span key={type} className="player-bar-captured-group" data-piece={type}>
                    {PIECE_GLYPHS[type].repeat(count)}
                  </span>
                ) : null;
              })}
            </span>
          )}
          {material.advantage > 0 && (
            <span className="player-bar-advantage">+{material.advantage}</span>
          )}
        </div>
      </div>
    </div>
  );
}

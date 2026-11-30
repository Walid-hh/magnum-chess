import { useState } from 'react';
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

/** King artwork (Cburnett, as used on the board) shown for a player without a name. */
function KingSilhouette({ side, label }: { side: Side; label: string }) {
  const body = side === 'white' ? '#fff' : '#000';
  const detail = side === 'white' ? '#000' : '#ececec';

  return (
    <svg
      className="player-bar-king"
      viewBox="0 0 45 45"
      width="100%"
      height="100%"
      role="img"
      aria-label={label}
    >
      <g fill="none" stroke="#000" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22.5 11.63V6M20 8h5" strokeLinejoin="miter" />
        <path
          d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5"
          fill={body}
          strokeLinecap="butt"
          strokeLinejoin="miter"
        />
        <path
          d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z"
          fill={body}
        />
        {side === 'black' && (
          <path
            d="M32 29.5s8.5-4 6.03-9.65C34.15 14 25 18 22.5 24.5v2.1-2.1C20 18 9.906 14 6.997 19.85c-2.497 5.65 4.853 9 4.853 9"
            stroke={detail}
          />
        )}
        <path
          d="M11.5 30c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0"
          stroke={detail}
        />
      </g>
    </svg>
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
          <KingSilhouette side={player.side} label={`${player.name} king`} />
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

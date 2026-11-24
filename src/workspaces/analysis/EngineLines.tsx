import { useMemo } from 'react';
import { formatMoveSequence, uciLineToSan } from '../../analysis';
import { formatScore, type EngineLine, type SideToMove } from '../../engine';

export interface EngineLinesProps {
  fen: string;
  sideToMove: SideToMove;
  lines: EngineLine[];
  multiPv: number;
  /** Plays the first move of a line (UCI). */
  onPlayMove: (uci: string) => void;
  emptyMessage: string;
}

const PV_PREVIEW_MOVES = 10;

export function EngineLines({
  fen,
  sideToMove,
  lines,
  multiPv,
  onPlayMove,
  emptyMessage,
}: EngineLinesProps) {
  const rows = useMemo(
    () =>
      lines.map((line) => {
        const sans = uciLineToSan(fen, line.pv, PV_PREVIEW_MOVES).map((m) => m.san);
        return { line, text: formatMoveSequence(fen, sans) };
      }),
    [fen, lines],
  );

  if (rows.length === 0) {
    return <p className="text-sm text-[var(--muted)]">{emptyMessage}</p>;
  }

  return (
    <ol className="engine-lines" aria-label={`Top ${multiPv} engine lines`}>
      {rows.map(({ line, text }) => {
        const firstMove = line.pv[0];
        const score = formatScore(line.score, sideToMove);
        return (
          <li key={line.multipv}>
            <button
              type="button"
              className="engine-line"
              disabled={!firstMove || !text}
              onClick={() => firstMove && onPlayMove(firstMove)}
              aria-label={`Line ${line.multipv}: ${score}, ${text || 'no moves'}. Play the first move.`}
            >
              <span
                className="engine-line-score"
                data-positive={score.startsWith('-') || score === '0-1' ? 'false' : 'true'}
              >
                {score}
              </span>
              <span className="engine-line-pv">{text || '—'}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

import { useMemo, type CSSProperties } from 'react';
import { formatMoveSequence, uciLineToSan } from '../../analysis';
import { formatScore, type EngineLine, type SideToMove } from '../../engine';

export interface EngineLinesProps {
  fen: string;
  sideToMove: SideToMove;
  lines: EngineLine[];
  multiPv: number;
  /** Plays the first move of a line (UCI). */
  onPlayMove: (uci: string) => void;
  /** A search is running but has no lines yet: keep `multiPv` placeholder rows in place. */
  loading?: boolean;
  emptyMessage: string;
}

const PV_PREVIEW_MOVES = 10;

export function EngineLines({
  fen,
  sideToMove,
  lines,
  multiPv,
  onPlayMove,
  loading = false,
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

  const style = { '--engine-rows': multiPv } as CSSProperties;

  if (rows.length === 0 && loading) {
    return (
      <ol
        className="engine-lines"
        style={style}
        aria-label={`Top ${multiPv} engine lines`}
        aria-busy="true"
      >
        {Array.from({ length: multiPv }, (_, i) => (
          <li key={i} className="engine-line engine-line-placeholder" aria-label="Searching…">
            <span className="engine-line-score" />
            <span className="engine-line-pv" />
          </li>
        ))}
      </ol>
    );
  }

  if (rows.length === 0) {
    return (
      <div className="engine-lines engine-lines-empty" style={style}>
        <p className="text-sm text-[var(--muted)]">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <ol className="engine-lines" style={style} aria-label={`Top ${multiPv} engine lines`}>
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

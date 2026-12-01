import { useRef, type KeyboardEvent } from 'react';
import { moveNumberLabel } from '../../analysis';
import type { EvaluatedMove } from '../../domain';
import { formatScore, sideToMoveFromFen, whiteBarPercent, type EngineScore } from '../../engine';

export interface EvaluationGraphProps {
  moves: readonly EvaluatedMove[];
  /** Ply shown on the board, highlighted on the graph. */
  activePly: number | null;
  onSelectPly: (ply: number) => void;
}

const WIDTH = 600;
const HEIGHT = 140;
const MARKED = new Set(['Brilliant', 'Inaccuracy', 'Mistake', 'Miss', 'Blunder']);

function evaluatedMoveScore(move: EvaluatedMove): EngineScore {
  if (move.mateIn !== null) return { type: 'mate', value: move.mateIn };
  return { type: 'cp', value: move.evalCp ?? 0 };
}

/**
 * Whole-game evaluation graph: White's winning chances after every ply (White area from the
 * bottom). Clicking a ply or pressing Enter jumps to it. The graph is a single Tab stop, on the
 * active ply, and ArrowLeft/ArrowRight step from ply to ply.
 */
export function EvaluationGraph({ moves, activePly, onSelectPly }: EvaluationGraphProps) {
  const hitRefs = useRef<Array<SVGRectElement | null>>([]);
  if (moves.length === 0) return null;

  const step = WIDTH / moves.length;
  const points = moves.map((move, index) => {
    const percent = whiteBarPercent(evaluatedMoveScore(move), sideToMoveFromFen(move.fen));
    return { move, x: step * (index + 0.5), y: HEIGHT - (percent / 100) * HEIGHT };
  });
  const first = points[0];
  const last = points[points.length - 1];
  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath =
    first && last
      ? `M0,${HEIGHT} L0,${first.y.toFixed(1)} ${linePath.replace(/^M/, 'L')} L${WIDTH},${last.y.toFixed(1)} L${WIDTH},${HEIGHT} Z`
      : '';

  const tabStopPly = (moves.find((move) => move.ply === activePly) ?? moves[0])?.ply;

  const handleKey = (event: KeyboardEvent, index: number) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      const move = moves[index];
      if (move) onSelectPly(move.ply);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      // Stop the board's own arrow-key navigation from also handling the key.
      event.stopPropagation();
      const nextIndex = index + (event.key === 'ArrowLeft' ? -1 : 1);
      const next = moves[nextIndex];
      if (!next) return;
      onSelectPly(next.ply);
      hitRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <figure className="eval-graph">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        preserveAspectRatio="none"
        role="group"
        aria-label="Evaluation graph"
      >
        <rect className="eval-graph-bg" x={0} y={0} width={WIDTH} height={HEIGHT} />
        <path className="eval-graph-area" d={areaPath} />
        <line className="eval-graph-mid" x1={0} x2={WIDTH} y1={HEIGHT / 2} y2={HEIGHT / 2} />
        <path
          className="eval-graph-line"
          d={linePath}
          fill="none"
          vectorEffect="non-scaling-stroke"
        />
        {points.map(({ move, x }) =>
          move.ply === activePly ? (
            <line
              key="active"
              className="eval-graph-active"
              x1={x}
              x2={x}
              y1={0}
              y2={HEIGHT}
              vectorEffect="non-scaling-stroke"
            />
          ) : null,
        )}
        {points.map(({ move, x, y }) =>
          MARKED.has(move.classification) ? (
            <circle
              key={`mark-${move.ply}`}
              className="eval-graph-mark"
              data-classification={move.classification}
              cx={x}
              cy={y}
              r={3.5}
              vectorEffect="non-scaling-stroke"
            />
          ) : null,
        )}
        {points.map(({ move, x }, index) => {
          const label = `${moveNumberLabel(move.ply)} ${move.san} (${move.classification}, ${formatScore(
            evaluatedMoveScore(move),
            sideToMoveFromFen(move.fen),
          )})`;
          return (
            <rect
              key={`hit-${move.ply}`}
              ref={(element) => {
                hitRefs.current[index] = element;
              }}
              className="eval-graph-hit"
              x={x - step / 2}
              y={0}
              width={step}
              height={HEIGHT}
              role="button"
              tabIndex={move.ply === tabStopPly ? 0 : -1}
              aria-label={`Jump to ${label}`}
              aria-current={move.ply === activePly ? 'step' : undefined}
              onClick={() => onSelectPly(move.ply)}
              onKeyDown={(event) => handleKey(event, index)}
            >
              <title>{label}</title>
            </rect>
          );
        })}
      </svg>
    </figure>
  );
}

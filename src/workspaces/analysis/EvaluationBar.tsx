import type { BoardOrientation } from '../../domain';
import {
  describeScore,
  formatScore,
  whiteBarPercent,
  type EngineScore,
  type SideToMove,
} from '../../engine';

export interface EvaluationBarProps {
  score: EngineScore | null;
  sideToMove: SideToMove;
  orientation: BoardOrientation;
}

/** Vertical Evaluation Bar: White's share grows from White's side of the board. */
export function EvaluationBar({ score, sideToMove, orientation }: EvaluationBarProps) {
  const percent = score ? whiteBarPercent(score, sideToMove) : 50;
  const label = score ? formatScore(score, sideToMove) : '…';
  const description = score ? describeScore(score, sideToMove) : 'Waiting for the engine';
  const whiteAhead = percent >= 50;

  return (
    <div
      className="eval-bar"
      data-orientation={orientation}
      role="meter"
      aria-label="Evaluation"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(percent)}
      aria-valuetext={`${label} — ${description}`}
      title={description}
    >
      <div className="eval-bar-fill" style={{ height: `${percent}%` }} />
      <span
        className="eval-bar-label"
        data-side={whiteAhead ? 'white' : 'black'}
        // Scores past ±99.99 pawns need a smaller type size to stay inside the bar.
        data-long={label.length > 6 ? 'true' : undefined}
      >
        {label}
      </span>
    </div>
  );
}

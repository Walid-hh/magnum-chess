import { useMemo, useState } from 'react';
import { History, Play, Repeat, Square, X } from 'lucide-react';
import { moveNumberLabel } from '../../analysis';
import {
  MOVE_CLASSIFICATIONS,
  type EvaluatedMove,
  type GameReviewRecord,
  type Side,
} from '../../domain';
import { countClassifications, type RetryDrillSide } from '../../review';
import { ClassificationBadge } from './ClassificationBadge';
import type { GameReviewController } from './useGameReview';

export interface GameReviewPanelProps {
  controller: GameReviewController;
  /** False when the board has no moves to review. */
  canRun: boolean;
  onRun: () => void;
  onOpenSaved: (review: GameReviewRecord) => void;
  /** Reviewed move leading to the board position, when the board is on a reviewed ply. */
  activeMove: EvaluatedMove | null;
  /** Sides with Inaccuracies, Mistakes, Misses or Blunders to retry in the shown Game Review. */
  retrySides: Side[];
  /** Side to pre-select for the Retry Drill (e.g. the imported player's side). */
  preferredRetrySide?: Side;
  onStartRetryDrill: (side: RetryDrillSide) => void;
}

const SIDE_LABELS: Record<RetryDrillSide, string> = {
  white: 'White',
  black: 'Black',
  both: 'Both sides',
};

function RetryDrillLauncher({
  sides,
  preferred,
  onStart,
}: {
  sides: Side[];
  preferred?: Side;
  onStart: (side: RetryDrillSide) => void;
}) {
  const options: RetryDrillSide[] = sides.length > 1 ? [...sides, 'both'] : sides;
  const [chosen, setChosen] = useState<RetryDrillSide | null>(null);
  const fallback = preferred && sides.includes(preferred) ? preferred : options[0];
  const side = chosen && options.includes(chosen) ? chosen : fallback;
  if (!side) {
    return (
      <p className="text-sm text-[var(--muted)]">
        No Inaccuracies, Mistakes, Misses or Blunders to retry — clean game!
      </p>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="segmented" role="group" aria-label="Retry Drill side">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            className="segmented-btn"
            aria-pressed={side === option}
            onClick={() => setChosen(option)}
          >
            {SIDE_LABELS[option]}
          </button>
        ))}
      </div>
      <button type="button" className="primary-btn" onClick={() => onStart(side)}>
        <Repeat size={15} aria-hidden="true" />
        <span>Start Retry Drill</span>
      </button>
    </div>
  );
}

function formatAccuracy(value: number | undefined): string {
  return value === undefined ? '—' : `${value.toFixed(1)}%`;
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : date.toLocaleString();
}

export function GameReviewPanel({
  controller,
  canRun,
  onRun,
  onOpenSaved,
  activeMove,
  retrySides,
  preferredRetrySide,
  onStartRetryDrill,
}: GameReviewPanelProps) {
  const { status, progress, error, review, savedReviews } = controller;
  const running = status === 'running';

  const counts = useMemo(
    () =>
      review
        ? {
            white: countClassifications(review.moves, 'white'),
            black: countClassifications(review.moves, 'black'),
          }
        : null,
    [review],
  );

  return (
    <section className="surface-card grid gap-3" aria-labelledby="review-heading">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="eyebrow">Stockfish worker pool</span>
          <h2 id="review-heading" className="text-xl">
            Game Review
          </h2>
        </div>
        <div className="flex flex-wrap gap-2">
          {running ? (
            <button type="button" className="secondary-btn" onClick={controller.cancel}>
              <Square size={14} aria-hidden="true" />
              <span>Cancel</span>
            </button>
          ) : (
            <button type="button" className="primary-btn" disabled={!canRun} onClick={onRun}>
              <Play size={15} aria-hidden="true" />
              <span>Run Game Review</span>
            </button>
          )}
          {review && !running && (
            <button
              type="button"
              className="secondary-btn"
              aria-label="Close Game Review"
              onClick={controller.close}
            >
              <X size={15} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {running && (
        <div className="grid gap-1.5" aria-live="polite">
          <progress
            className="review-progress"
            aria-label="Game Review progress"
            value={progress?.completedPlies ?? 0}
            max={Math.max(1, progress?.totalPlies ?? 1)}
          />
          <span className="text-xs text-[var(--muted)]">
            {progress
              ? `Analyzed ${progress.completedPlies} of ${progress.totalPlies} plies…`
              : 'Starting Stockfish workers…'}
          </span>
        </div>
      )}

      {error && (
        <p role="alert" className="feedback tone-text text-sm" data-tone="danger">
          {error}
        </p>
      )}

      {!review && !running && !error && (
        <p className="text-sm text-[var(--muted)]">
          {canRun
            ? 'Classify every move of the main line, measure accuracy, and plot the evaluation graph.'
            : 'Load a PGN or play some moves to run a Game Review.'}
        </p>
      )}

      {review && counts && (
        <div className="grid gap-3" aria-label="Game Review summary" role="region">
          <div className="text-sm">
            <strong>{review.title}</strong>
            {review.opening && <span className="text-[var(--muted)]"> · {review.opening}</span>}
          </div>
          <div className="review-accuracy-grid">
            <div className="review-accuracy" data-side="white">
              <span className="eyebrow">White accuracy</span>
              <span className="review-accuracy-value" aria-label="White accuracy">
                {formatAccuracy(review.whiteAccuracy)}
              </span>
              {review.whitePlayer && (
                <span className="text-xs text-[var(--muted)]">{review.whitePlayer}</span>
              )}
            </div>
            <div className="review-accuracy" data-side="black">
              <span className="eyebrow">Black accuracy</span>
              <span className="review-accuracy-value" aria-label="Black accuracy">
                {formatAccuracy(review.blackAccuracy)}
              </span>
              {review.blackPlayer && (
                <span className="text-xs text-[var(--muted)]">{review.blackPlayer}</span>
              )}
            </div>
          </div>
          <table className="review-counts" aria-label="Move Classification counts">
            <thead>
              <tr>
                <th scope="col">White</th>
                <th scope="col">Move Classification</th>
                <th scope="col">Black</th>
              </tr>
            </thead>
            <tbody>
              {MOVE_CLASSIFICATIONS.map((classification) => (
                <tr key={classification} data-classification={classification}>
                  <td>{counts.white[classification]}</td>
                  <th scope="row">
                    <ClassificationBadge classification={classification} showLabel />
                  </th>
                  <td>{counts.black[classification]}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <RetryDrillLauncher
            key={review.id}
            sides={retrySides}
            preferred={preferredRetrySide}
            onStart={onStartRetryDrill}
          />
          {activeMove && (
            <p className="review-active-move" role="status">
              <ClassificationBadge classification={activeMove.classification} />
              <span>
                <strong>
                  {moveNumberLabel(activeMove.ply)} {activeMove.san}
                </strong>
                {` · ${activeMove.classification}`}
                {activeMove.bestMoveSan &&
                activeMove.bestMoveUci !== activeMove.uci &&
                activeMove.classification !== 'Book'
                  ? ` — best was ${activeMove.bestMoveSan}`
                  : ''}
              </span>
            </p>
          )}
        </div>
      )}

      <details className="review-saved">
        <summary>
          <History size={14} aria-hidden="true" />
          <span>Saved Reviews ({savedReviews.length})</span>
        </summary>
        {savedReviews.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">No saved Game Reviews yet.</p>
        ) : (
          <ul className="review-saved-list" aria-label="Saved Reviews">
            {savedReviews.map((saved) => (
              <li key={saved.id}>
                <button
                  type="button"
                  className="review-saved-item"
                  aria-current={saved.id === review?.id ? 'true' : undefined}
                  onClick={() => onOpenSaved(saved)}
                >
                  <span className="font-semibold">{saved.title}</span>
                  <span className="text-xs text-[var(--muted)]">
                    {formatDate(saved.updatedAt)} · White {formatAccuracy(saved.whiteAccuracy)} ·
                    Black {formatAccuracy(saved.blackAccuracy)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </details>
    </section>
  );
}

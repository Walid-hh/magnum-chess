import { ArrowRight, Eye, Lightbulb, LogOut, Repeat, RotateCcw, Target } from 'lucide-react';
import { moveNumberLabel } from '../../analysis';
import {
  currentRetryMoment,
  isCurrentMomentSolved,
  isRetryDrillComplete,
  summarizeRetryDrill,
} from '../../review';
import { ClassificationBadge } from './ClassificationBadge';
import type { RetryDrillController } from './useRetryDrill';

export interface RetryDrillPanelProps {
  controller: RetryDrillController;
}

export function RetryDrillPanel({ controller }: RetryDrillPanelProps) {
  const { state, pendingFen, error } = controller;
  if (!state) return null;

  const complete = isRetryDrillComplete(state);
  const moment = currentRetryMoment(state);
  const solved = isCurrentMomentSolved(state);
  const attempt = state.lastAttempt;
  const isLast = state.index === state.moments.length - 1;
  const skipsSolved = controller.totalPositions > state.moments.length;

  return (
    <section className="surface-card retry-drill grid gap-3" aria-labelledby="retry-drill-heading">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="eyebrow">
            {complete ? 'Drill complete' : `Position ${state.index + 1} of ${state.moments.length}`}
          </span>
          <h2 id="retry-drill-heading" className="text-xl">
            Retry Drill
          </h2>
        </div>
        <div className="flex flex-wrap gap-2">
          {!complete && skipsSolved && <ReplayAllButton onClick={controller.replayAll} />}
          <button type="button" className="secondary-btn" onClick={controller.exit}>
            <LogOut size={15} aria-hidden="true" />
            <span>Exit Drill</span>
          </button>
        </div>
      </div>

      {complete ? (
        <RetryDrillSummaryView controller={controller} />
      ) : (
        moment && (
          <>
            <p className="review-active-move">
              <ClassificationBadge classification={moment.classification} />
              <span>
                You played{' '}
                <strong>
                  {moveNumberLabel(moment.ply)} {moment.playedSan}
                </strong>{' '}
                ({moment.classification}) — find a stronger move for{' '}
                {moment.side === 'white' ? 'White' : 'Black'}!
              </span>
            </p>

            <div aria-live="polite">
              {pendingFen ? (
                <p role="status" className="text-sm text-[var(--muted)]">
                  Stockfish is checking your move…
                </p>
              ) : error ? (
                <p role="alert" className="feedback tone-text text-sm" data-tone="danger">
                  {error}
                </p>
              ) : attempt ? (
                <p
                  role="status"
                  className="feedback tone-text text-sm font-semibold"
                  data-tone={attempt.verdict === 'accepted' ? 'success' : 'danger'}
                  data-verdict={attempt.verdict}
                >
                  {attempt.message}
                </p>
              ) : state.revealed && moment.bestMoveSan ? (
                <p role="status" className="feedback text-sm" data-tone="hint">
                  The best move was <strong>{moment.bestMoveSan}</strong>. Play it on the board or
                  move on.
                </p>
              ) : state.hintLevel > 0 ? (
                <p role="status" className="feedback tone-text text-sm" data-tone="hint">
                  {state.hintLevel === 1
                    ? 'Hint: the highlighted piece has the strong move.'
                    : 'Hint: follow the arrow.'}
                </p>
              ) : (
                <p className="text-sm text-[var(--muted)]">
                  Play a move on the board. Anything close to the engine&apos;s best move counts.
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-2" role="group" aria-label="Retry Drill controls">
              {attempt && attempt.verdict !== 'accepted' && (
                <button type="button" className="secondary-btn" onClick={controller.retry}>
                  <RotateCcw size={15} aria-hidden="true" />
                  <span>Retry</span>
                </button>
              )}
              <button
                type="button"
                className="secondary-btn hint-btn"
                disabled={solved || state.hintLevel >= 2 || !moment.bestMoveUci}
                onClick={controller.hint}
              >
                <Lightbulb size={15} aria-hidden="true" />
                <span>Hint</span>
              </button>
              <button
                type="button"
                className="secondary-btn"
                disabled={solved || state.revealed || !moment.bestMoveSan}
                onClick={controller.reveal}
              >
                <Eye size={15} aria-hidden="true" />
                <span>Show Best</span>
              </button>
              <button
                type="button"
                className={solved ? 'primary-btn' : 'secondary-btn'}
                disabled={pendingFen !== null}
                onClick={controller.next}
              >
                <ArrowRight size={15} aria-hidden="true" />
                <span>{isLast ? 'Finish Drill' : 'Next Position'}</span>
              </button>
            </div>
          </>
        )
      )}
    </section>
  );
}

function ReplayAllButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="secondary-btn" onClick={onClick}>
      <Repeat size={15} aria-hidden="true" />
      <span>Replay All</span>
    </button>
  );
}

function RetryDrillSummaryView({ controller }: RetryDrillPanelProps) {
  if (!controller.state) return null;
  const summary = summarizeRetryDrill(controller.state);
  return (
    <div className="grid gap-2" role="region" aria-label="Retry Drill summary">
      <p className="flex items-center gap-2 text-sm">
        <Target size={16} aria-hidden="true" />
        <span>
          You solved <strong>{summary.solved}</strong> of <strong>{summary.total}</strong>{' '}
          {summary.total === 1 ? 'position' : 'positions'}.
        </span>
      </p>
      <dl className="retry-summary text-sm">
        <dt>First try</dt>
        <dd>{summary.solvedFirstTry}</dd>
        <dt>With a hint</dt>
        <dd>{summary.solvedWithHint}</dd>
        <dt>Best move shown</dt>
        <dd>{summary.revealed}</dd>
        <dt>Skipped</dt>
        <dd>{summary.skipped}</dd>
      </dl>
      <div>
        <ReplayAllButton onClick={controller.replayAll} />
      </div>
    </div>
  );
}

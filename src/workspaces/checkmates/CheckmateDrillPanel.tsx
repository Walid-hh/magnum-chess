import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Lightbulb, RotateCcw, Undo2 } from 'lucide-react';
import {
  applyCheckmateDrillDefenderMove,
  canTakeBackCheckmateDrillMove,
  createCheckmateDrillSession,
  getCheckmateDrillExercise,
  getCheckmateDrillHint,
  isLiveCheckmateDrillExercise,
  nextCheckmateDrillExercise,
  queryLiveDrillBestMove,
  requestCheckmateDrillHint,
  resolveLiveDrillHintFromUci,
  restartCheckmateDrillExercise,
  setCheckmateDrillLiveHint,
  submitCheckmateDrillMove,
  takeBackCheckmateDrillMove,
  type CheckmateDrillFailureReason,
  type CheckmateDrillSession,
  type CheckmatePattern,
  type LiveDrillQueryOptions,
} from '../../checkmates';
import { ChessBoard, type BoardMoveEvent } from '../../components/board';
import type { Side } from '../../domain';
import type { EngineAdapter } from '../../engine';
import { playChessSound, type ChessSoundKind } from '../../lib/sound';
import { useAppStore } from '../../store/useAppStore';
import { HintSteps } from './HintSteps';

/** Keeps the opponent's reply cue audibly apart from the cue of the player's own move. */
const REPLY_SOUND_DELAY_MS = 250;

const FAILURE_TITLES: Record<CheckmateDrillFailureReason, string> = {
  stalemate: 'Stalemate',
  'insufficient-material': 'Insufficient Material',
  'threefold-repetition': 'Threefold Repetition',
  'fifty-move-draw': '50-Move Draw',
};

/** The Drill Mode position as seen by the surrounding view, for handoffs to other workspaces. */
export interface CheckmateDrillPosition {
  /** The position currently on the board. */
  fen: string;
  /** Setup position of the current exercise. */
  startFen: string;
  /** The side the player drills. */
  side: Side;
  /** True when the exercise is finished (solved or failed) so Bot practice starts from setup. */
  isComplete: boolean;
}

export interface CheckmateDrillPanelProps {
  pattern: CheckmatePattern;
  /** Exercises already solved, as stored in local progress. */
  drilledExerciseIds: readonly string[];
  /** The engine for live exercises, or null to play the deterministic fallback. */
  getEngine: () => EngineAdapter | null;
  onExerciseCompleted: (exerciseId: string) => void;
  /** Reports the position on the board, for handoffs to other workspaces. */
  onPositionChange?: (position: CheckmateDrillPosition) => void;
}

/**
 * Runs at most one live exercise search at a time. A cancelled or superseded search is
 * stopped and never delivers its result.
 */
function useLiveSearch(getEngine: () => EngineAdapter | null) {
  const [searching, setSearching] = useState(false);
  const requestIdRef = useRef(0);
  const controllerRef = useRef<AbortController | null>(null);

  const cancel = useCallback(() => {
    requestIdRef.current += 1;
    controllerRef.current?.abort();
    controllerRef.current = null;
    setSearching(false);
  }, []);

  const search = useCallback(
    (
      fen: string,
      query: Omit<LiveDrillQueryOptions, 'signal'>,
      onResult: (uci: string | null) => void,
    ) => {
      cancel();
      const requestId = requestIdRef.current;
      const controller = new AbortController();
      controllerRef.current = controller;
      setSearching(true);
      const options = { ...query, signal: controller.signal };
      void queryLiveDrillBestMove(getEngine(), fen, options).then((uci) => {
        if (requestId !== requestIdRef.current) return;
        controllerRef.current = null;
        setSearching(false);
        onResult(uci);
      });
    },
    [cancel, getEngine],
  );

  useEffect(() => cancel, [cancel]);

  return { search, cancel, searching };
}

/** Drill Mode: the player delivers the mate; the app plays the defender's replies. */
export function CheckmateDrillPanel({
  pattern,
  drilledExerciseIds,
  getEngine,
  onExerciseCompleted,
  onPositionChange,
}: CheckmateDrillPanelProps) {
  const preferences = useAppStore((s) => s.preferences);
  const setShowCoordinates = useAppStore((s) => s.setShowCoordinates);
  const setShowSquareCoordinates = useAppStore((s) => s.setShowSquareCoordinates);
  const setSoundEnabled = useAppStore((s) => s.setSoundEnabled);

  // Resume on the first unsolved exercise, or the first one when all are solved.
  const [session, setSession] = useState(() => {
    const unsolved = pattern.drill.findIndex(({ id }) => !drilledExerciseIds.includes(id));
    return createCheckmateDrillSession(pattern, Math.max(0, unsolved), drilledExerciseIds);
  });
  const [flipped, setFlipped] = useState(false);
  // The message of the latest rejected move, which colours the feedback as an error.
  const [rejectedFeedback, setRejectedFeedback] = useState<string | null>(null);
  const exercise = getCheckmateDrillExercise(session);
  const live = isLiveCheckmateDrillExercise(exercise);
  const hint = useMemo(() => getCheckmateDrillHint(session), [session]);
  const { search, cancel: cancelSearch, searching } = useLiveSearch(getEngine);
  const liveBadgeId = useId();

  const playing = session.status === 'playing';
  const thinking = session.status === 'thinking';
  const failed = session.status === 'failed';
  const { failureReason } = session;
  const complete = session.status === 'exercise-complete' || session.status === 'pattern-complete';
  const solved = new Set([...drilledExerciseIds, ...session.completedExerciseIds]);
  const solvedCount = pattern.drill.filter(({ id }) => solved.has(id)).length;
  const sideName = session.playerSide === 'white' ? 'White' : 'Black';
  const otherSide = session.playerSide === 'white' ? 'black' : 'white';
  const defenderName = session.playerSide === 'white' ? 'Black' : 'White';
  const rejected = session.feedback !== null && session.feedback === rejectedFeedback;
  // Live exercises accept any legal move, so only a scripted move can be praised as correct.
  const feedbackTone =
    failed || rejected
      ? 'danger'
      : complete || (!live && session.feedback !== null)
        ? 'success'
        : 'neutral';

  const hasInteractedRef = useRef(false);
  const replySoundTimersRef = useRef(new Set<number>());
  const cancelReplySounds = () => {
    replySoundTimersRef.current.forEach((timer) => window.clearTimeout(timer));
    replySoundTimersRef.current.clear();
  };
  useEffect(() => {
    const timers = replySoundTimersRef.current;
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, []);
  const playReplySound = useCallback((kind: ChessSoundKind, delay: number) => {
    const timer = window.setTimeout(() => {
      replySoundTimersRef.current.delete(timer);
      const { soundEnabled } = useAppStore.getState().preferences;
      playChessSound(kind, soundEnabled);
    }, delay);
    replySoundTimersRef.current.add(timer);
  }, []);

  // If saved progress finishes loading after Drill Mode mounts (before the player acts),
  // jump to the first unsolved exercise and seed completedExerciseIds.
  useEffect(() => {
    if (drilledExerciseIds.length === 0) return;
    setSession((current) => {
      const merged = [...new Set([...current.completedExerciseIds, ...drilledExerciseIds])];
      const untouched =
        !hasInteractedRef.current &&
        current.ply === 0 &&
        current.wrongAttempts === 0 &&
        current.hintTier === 0 &&
        current.status === 'playing';
      if (untouched) {
        const unsolved = pattern.drill.findIndex(({ id }) => !merged.includes(id));
        const nextIndex = Math.max(0, unsolved);
        if (nextIndex !== current.exerciseIndex) {
          return createCheckmateDrillSession(pattern, nextIndex, merged);
        }
      }
      if (merged.length === current.completedExerciseIds.length) {
        return current;
      }
      return { ...current, completedExerciseIds: merged };
    });
  }, [drilledExerciseIds, pattern]);

  // Live exercises: answer the player's move with the defender's reply.
  useEffect(() => {
    if (session.status !== 'thinking') return;
    const startedAt = performance.now();
    search(session.fen, { role: 'defender' }, (uci) => {
      if (!uci) return;
      const { session: replied, opponentReply } = applyCheckmateDrillDefenderMove(session, uci);
      if (!opponentReply) return;
      // A session that changed meanwhile is searched again by this effect.
      setSession((current) => (current === session ? replied : current));
      const elapsed = performance.now() - startedAt;
      playReplySound(opponentReply.soundKind, Math.max(0, REPLY_SOUND_DELAY_MS - elapsed));
    });
    return cancelSearch;
  }, [session, search, cancelSearch, playReplySound]);

  useEffect(() => {
    onPositionChange?.({
      fen: session.fen,
      startFen: exercise.startFen,
      side: exercise.side,
      isComplete: complete || failed,
    });
  }, [session.fen, complete, failed, exercise, onPositionChange]);

  const handleMove = (move: BoardMoveEvent) => {
    hasInteractedRef.current = true;
    const result = submitCheckmateDrillMove(session, {
      from: move.from,
      to: move.to,
      promotion: move.promotion,
    });
    if (result.outcome === 'illegal') return false;

    cancelSearch();
    setSession(result.session);
    if (result.outcome === 'wrong') {
      setRejectedFeedback(result.session.feedback);
      playChessSound('error', preferences.soundEnabled);
      return false;
    }

    // A follow-up move leaves this pending: the reply is already on the board.
    const reply = result.opponentReply;
    if (reply) playReplySound(reply.soundKind, REPLY_SOUND_DELAY_MS);
    if (result.outcome === 'exercise-complete' || result.outcome === 'pattern-complete') {
      onExerciseCompleted(exercise.id);
    }
    return true;
  };

  const changeSession = (next: (current: CheckmateDrillSession) => CheckmateDrillSession) => {
    hasInteractedRef.current = true;
    cancelSearch();
    cancelReplySounds();
    setSession(next);
  };

  const selectExercise = (index: number) =>
    changeSession((current) =>
      createCheckmateDrillSession(pattern, index, [
        ...current.completedExerciseIds,
        ...drilledExerciseIds,
      ]),
    );

  const restart = () => changeSession(restartCheckmateDrillExercise);
  const takeBack = () => changeSession(takeBackCheckmateDrillMove);

  /** Climbs the Hint Ladder; live exercises first look up the move to recommend. */
  const requestHint = () => {
    hasInteractedRef.current = true;
    if (!live || session.hintTier === 0 || session.liveHint) {
      setSession(requestCheckmateDrillHint);
      return;
    }
    const query = { role: 'hint', positionCounts: session.positionCounts } as const;
    search(session.fen, query, (uci) => {
      const liveHint = uci ? resolveLiveDrillHintFromUci(session.fen, uci) : null;
      if (!liveHint) return;
      setSession((current) =>
        requestCheckmateDrillHint(setCheckmateDrillLiveHint(current, liveHint)),
      );
    });
  };

  const takeBackButton = (className: string) => (
    <button
      type="button"
      className={className}
      disabled={!canTakeBackCheckmateDrillMove(session)}
      onClick={takeBack}
    >
      <Undo2 size={15} aria-hidden="true" />
      <span>Take back</span>
    </button>
  );
  const restartButton = (
    <button type="button" className="secondary-btn" onClick={restart}>
      <RotateCcw size={15} aria-hidden="true" />
      <span>Restart</span>
    </button>
  );

  return (
    <div className="board-layout">
      <div className="hint-board grid min-w-0 gap-3">
        <ChessBoard
          fen={session.fen}
          orientation={flipped ? otherSide : session.playerSide}
          interactive={playing}
          allowedColor={session.playerSide}
          lastMove={session.lastMove ?? undefined}
          arrows={hint.arrows}
          highlights={hint.highlights}
          showCoordinates={preferences.showCoordinates}
          showSquareCoordinates={preferences.showSquareCoordinates}
          soundEnabled={preferences.soundEnabled}
          showControls
          ariaLabel={`${pattern.name} Drill Mode board`}
          onMove={handleMove}
          onOrientationChange={() => setFlipped((current) => !current)}
          onToggleCoordinates={(next) => void setShowCoordinates(next)}
          onToggleSquareCoordinates={(next) => void setShowSquareCoordinates(next)}
          onToggleSound={(next) => void setSoundEnabled(next)}
        />
        {(playing || thinking) && (
          <div className="flex flex-wrap gap-2">
            {live && takeBackButton('secondary-btn')}
            {restartButton}
          </div>
        )}
      </div>

      <div className="grid min-w-0 gap-4">
        <section className="surface-card grid gap-4">
          <div className="grid gap-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="eyebrow">
                Exercise {session.exerciseIndex + 1} of {pattern.drill.length} ·{' '}
                {isLiveCheckmateDrillExercise(exercise)
                  ? 'Live'
                  : `Mate in ${Math.ceil(exercise.solution.length / 2)}`}
              </span>
              <span className="move-badge">
                {solvedCount} / {pattern.drill.length} solved
              </span>
            </div>
            <h2 className="text-xl">{exercise.title}</h2>
            <p className="text-sm text-[var(--muted)]">
              {isLiveCheckmateDrillExercise(exercise)
                ? `${exercise.instructions ?? `${sideName} to move and mate.`} Any legal path to checkmate completes the exercise.`
                : `${sideName} to move and mate. The opponent’s replies are played for you.`}
            </p>
          </div>

          <div
            className="segmented segmented-wrap justify-self-start"
            role="group"
            aria-label="Exercises"
          >
            {pattern.drill.map((item, index) => {
              const badgeId = `${liveBadgeId}-${index}`;
              const isLive = isLiveCheckmateDrillExercise(item);
              return (
                <button
                  key={item.id}
                  type="button"
                  className="segmented-btn text-sm"
                  aria-pressed={session.exerciseIndex === index}
                  aria-describedby={isLive ? badgeId : undefined}
                  onClick={() => selectExercise(index)}
                >
                  {solved.has(item.id) && (
                    <CheckCircle2 size={14} aria-label="Solved" className="text-[var(--success)]" />
                  )}
                  <span>Exercise {index + 1}</span>
                  {isLive && (
                    // Described rather than named, so the button stays "Exercise N".
                    <span id={badgeId} aria-hidden="true" className="tag">
                      Live
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="feedback grid gap-3" data-tone={feedbackTone}>
            <div role="status" aria-label="Drill feedback" aria-live="polite">
              {failureReason && (
                <h3 className="feedback-title font-semibold">{FAILURE_TITLES[failureReason]}</h3>
              )}
              {session.feedback ? (
                <p
                  className={`text-sm font-semibold ${complete || rejected ? 'feedback-title' : ''}`}
                >
                  {session.feedback}
                </p>
              ) : (
                <p className="text-sm text-[var(--muted)]">Your move as {sideName}.</p>
              )}
            </div>
            {thinking && (
              <p className="flex items-center gap-2 text-sm text-[var(--muted)]">
                <span className="badge-dot animate-pulse" aria-hidden="true" />
                {defenderName} is thinking…
              </p>
            )}
            {failed && (
              <div className="flex flex-wrap gap-2">
                {takeBackButton('primary-btn')}
                {restartButton}
              </div>
            )}
          </div>

          {complete && (
            <div
              className="feedback grid gap-2"
              data-tone="success"
              role="region"
              aria-label="Exercise complete"
            >
              <p className="feedback-title flex items-center gap-1.5 font-semibold">
                <CheckCircle2 size={16} aria-hidden="true" />
                {solvedCount === pattern.drill.length
                  ? `${pattern.name} drilled! Every exercise is solved.`
                  : 'Exercise solved!'}
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="primary-btn"
                  onClick={() => changeSession(nextCheckmateDrillExercise)}
                >
                  Next exercise →
                </button>
                {restartButton}
              </div>
            </div>
          )}
        </section>

        <section className="surface-card hint-ladder grid gap-3" aria-label="Hint Ladder">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl">Hint Ladder</h2>
            <button
              type="button"
              className="secondary-btn hint-btn"
              disabled={!playing || searching || session.hintTier >= 3}
              onClick={requestHint}
            >
              <Lightbulb size={15} aria-hidden="true" />
              <span>{hint.tier === 0 ? 'Hint' : 'Next hint'}</span>
            </button>
          </div>
          <HintSteps tier={hint.tier} />
          {hint.tier === 0 ? (
            <p className="text-sm text-[var(--muted)]">
              Stuck? Reveal one step at a time: the idea, then the piece, then the move.
            </p>
          ) : (
            <ol className="hint-reveal" aria-live="polite">
              <HintRow label="Concept" text={hint.concept} />
              <HintRow label="Piece" text={hint.piece} />
              <HintRow label="Move" text={hint.move} />
            </ol>
          )}
          {playing && searching && (
            <p className="text-sm text-[var(--muted)]" aria-live="polite">
              Finding the best move…
            </p>
          )}
        </section>
      </div>
    </div>
  );
}

/** One revealed rung of the Hint Ladder; renders nothing while it is still hidden. */
function HintRow({ label, text }: { label: string; text: string | null }) {
  if (!text) return null;
  return (
    <li className="flex items-baseline gap-2.5">
      <span className="tag">{label}</span>
      <span>{text}</span>
    </li>
  );
}

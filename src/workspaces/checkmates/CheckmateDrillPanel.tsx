import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Lightbulb, RotateCcw } from 'lucide-react';
import {
  createCheckmateDrillSession,
  getCheckmateDrillExercise,
  getCheckmateDrillHint,
  nextCheckmateDrillExercise,
  requestCheckmateDrillHint,
  restartCheckmateDrillExercise,
  submitCheckmateDrillMove,
  type CheckmateDrillSession,
  type CheckmatePattern,
} from '../../checkmates';
import { ChessBoard, type BoardMoveEvent } from '../../components/board';
import type { Side } from '../../domain';
import { playChessSound } from '../../lib/sound';
import { useAppStore } from '../../store/useAppStore';

/** Keeps the opponent's reply cue audibly apart from the cue of the player's own move. */
const REPLY_SOUND_DELAY_MS = 250;

/** The Drill Mode board as seen by the surrounding view, for handoffs to other workspaces. */
export interface CheckmateDrillPosition {
  fen: string;
  /** Setup position of the current exercise. */
  startFen: string;
  /** The side the player drills. */
  side: Side;
  isComplete: boolean;
}

export interface CheckmateDrillPanelProps {
  pattern: CheckmatePattern;
  /** Exercises already solved, as stored in local progress. */
  drilledExerciseIds: readonly string[];
  onExerciseCompleted: (exerciseId: string) => void;
  /** Reports the position on the board, for handoffs to other workspaces. */
  onPositionChange?: (position: CheckmateDrillPosition) => void;
}

/** Drill Mode: the player delivers the mate; the app plays the defender's replies. */
export function CheckmateDrillPanel({
  pattern,
  drilledExerciseIds,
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
  const exercise = getCheckmateDrillExercise(session);
  const hint = useMemo(() => getCheckmateDrillHint(session), [session]);

  const playing = session.status === 'playing';
  const solved = new Set([...drilledExerciseIds, ...session.completedExerciseIds]);
  const solvedCount = pattern.drill.filter(({ id }) => solved.has(id)).length;
  const sideName = session.playerSide === 'white' ? 'White' : 'Black';
  const otherSide = session.playerSide === 'white' ? 'black' : 'white';
  const mateIn = Math.ceil(exercise.solution.length / 2);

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

  useEffect(() => {
    onPositionChange?.({
      fen: session.fen,
      startFen: exercise.startFen,
      side: exercise.side,
      isComplete: session.status !== 'playing',
    });
  }, [session.fen, session.status, exercise, onPositionChange]);

  const handleMove = (move: BoardMoveEvent) => {
    hasInteractedRef.current = true;
    const result = submitCheckmateDrillMove(session, {
      from: move.from,
      to: move.to,
      promotion: move.promotion,
    });
    if (result.outcome === 'illegal') return false;

    setSession(result.session);
    if (result.outcome === 'wrong') {
      playChessSound('error', preferences.soundEnabled);
      return false;
    }

    const reply = result.opponentReply;
    if (reply) {
      // A follow-up move leaves this pending: the reply is already on the board.
      const timer = window.setTimeout(() => {
        replySoundTimersRef.current.delete(timer);
        const { soundEnabled } = useAppStore.getState().preferences;
        playChessSound(reply.soundKind, soundEnabled);
      }, REPLY_SOUND_DELAY_MS);
      replySoundTimersRef.current.add(timer);
    }
    if (result.outcome === 'exercise-complete' || result.outcome === 'pattern-complete') {
      onExerciseCompleted(exercise.id);
    }
    return true;
  };

  const changeSession = (next: (current: CheckmateDrillSession) => CheckmateDrillSession) => {
    hasInteractedRef.current = true;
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

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,560px)_minmax(0,1fr)]">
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

      <div className="grid gap-4">
        <section className="surface-card grid gap-4">
          <div className="grid gap-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="eyebrow">
                Exercise {session.exerciseIndex + 1} of {pattern.drill.length} · Mate in {mateIn}
              </span>
              <span className="move-badge">
                {solvedCount} / {pattern.drill.length} solved
              </span>
            </div>
            <h2 className="text-xl">{exercise.title}</h2>
            <p className="text-sm text-[var(--muted)]">
              {sideName} to move and mate. The opponent’s replies are played for you.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Exercises">
            {pattern.drill.map((item, index) => (
              <button
                key={item.id}
                type="button"
                className="quiet-btn text-sm"
                aria-pressed={session.exerciseIndex === index}
                onClick={() => selectExercise(index)}
              >
                {solved.has(item.id) && (
                  <CheckCircle2 size={14} aria-label="Solved" className="text-[var(--good)]" />
                )}
                <span>Exercise {index + 1}</span>
              </button>
            ))}
          </div>

          <div
            className="rounded-lg border border-[var(--line)] bg-[var(--raised)] p-3"
            role="status"
            aria-label="Drill feedback"
            aria-live="polite"
          >
            {session.feedback ? (
              <p className={`text-sm font-semibold ${playing ? '' : 'text-[var(--good)]'}`}>
                {session.feedback}
              </p>
            ) : (
              <p className="text-sm text-[var(--muted)]">Your move as {sideName}.</p>
            )}
          </div>

          {playing ? (
            <button type="button" className="quiet-btn justify-self-start" onClick={restart}>
              <RotateCcw size={15} aria-hidden="true" />
              <span>Restart</span>
            </button>
          ) : (
            <div
              className="grid gap-2 rounded-lg border border-[var(--gold)] p-3"
              role="region"
              aria-label="Exercise complete"
            >
              <p className="flex items-center gap-1.5 font-semibold">
                <CheckCircle2 size={16} aria-hidden="true" className="text-[var(--gold)]" />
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
                <button type="button" className="quiet-btn" onClick={restart}>
                  <RotateCcw size={15} aria-hidden="true" />
                  <span>Restart</span>
                </button>
              </div>
            </div>
          )}
        </section>

        <section className="surface-card grid gap-3" aria-label="Hint Ladder">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl">Hint Ladder</h2>
            <button
              type="button"
              className="quiet-btn"
              disabled={!playing || session.hintTier >= 3}
              onClick={() => setSession(requestCheckmateDrillHint)}
            >
              <Lightbulb size={15} aria-hidden="true" />
              <span>{hint.tier === 0 ? 'Hint' : 'Next hint'}</span>
            </button>
          </div>
          {hint.tier === 0 ? (
            <p className="text-sm text-[var(--muted)]">
              Stuck? Reveal one step at a time: the idea, then the piece, then the move.
            </p>
          ) : (
            <ol className="grid gap-2" aria-live="polite">
              <HintRow label="Concept" text={hint.concept} />
              <HintRow label="Piece" text={hint.piece} />
              <HintRow label="Move" text={hint.move} />
            </ol>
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
      <span className="move-badge">{label}</span>
      <span className="text-sm">{text}</span>
    </li>
  );
}

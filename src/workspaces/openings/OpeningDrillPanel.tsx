import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Lightbulb, RotateCcw, Swords, Undo2 } from 'lucide-react';
import { movesToPgn } from '../../bots';
import { ChessBoard, type BoardMoveEvent } from '../../components/board';
import { soundKindFromSan } from '../../components/board/boardLogic';
import { STARTING_FEN, type BoardArrow, type BoardOrientation } from '../../domain';
import { playChessSound } from '../../lib/sound';
import {
  createDrillSession,
  getDrillView,
  requestDrillHint,
  restartDrill,
  retryDrillMove,
  submitDrillMove,
  type DrillSession,
  type OpeningCourse,
} from '../../openings';
import { useAppStore } from '../../store/useAppStore';

/** Keeps the opponent's reply cue audibly apart from the cue of the player's own move. */
const REPLY_SOUND_DELAY_MS = 250;

export interface OpeningDrillPanelProps {
  course: OpeningCourse;
  lineId: string;
  onDrillCompleted: (session: DrillSession) => void;
  /** Present when the course has a Line after this one. */
  onNextLine?: () => void;
}

interface WrongMove {
  fen: string;
  arrow: BoardArrow;
}

/** Drill Mode: the player recalls their side's moves of one Line; the app plays the opponent. */
export function OpeningDrillPanel({
  course,
  lineId,
  onDrillCompleted,
  onNextLine,
}: OpeningDrillPanelProps) {
  const preferences = useAppStore((s) => s.preferences);
  const setShowCoordinates = useAppStore((s) => s.setShowCoordinates);
  const setShowSquareCoordinates = useAppStore((s) => s.setShowSquareCoordinates);
  const setSoundEnabled = useAppStore((s) => s.setSoundEnabled);
  const navigateWithHandoff = useAppStore((s) => s.navigateWithHandoff);

  const [session, setSession] = useState(() => createDrillSession(course, lineId));
  const [wrongMove, setWrongMove] = useState<WrongMove | null>(null);
  const [orientation, setOrientation] = useState<BoardOrientation>(course.side);
  const view = getDrillView(session);
  const feedbackTone =
    view.isComplete || (session.hintTier === 0 && session.lastVerdict === 'correct')
      ? 'success'
      : session.lastVerdict === 'wrong'
        ? 'danger'
        : session.hintTier > 0
          ? 'hint'
          : 'neutral';
  const line = course.lines.find((candidate) => candidate.id === lineId);
  const sideName = course.side === 'white' ? 'White' : 'Black';

  const reported = useRef(false);
  useEffect(() => {
    if (view.isComplete && !reported.current) {
      reported.current = true;
      onDrillCompleted(session);
    }
  }, [onDrillCompleted, session, view.isComplete]);

  const replySoundTimersRef = useRef(new Set<number>());
  const cancelReplySounds = () => {
    replySoundTimersRef.current.forEach((timer) => window.clearTimeout(timer));
    replySoundTimersRef.current.clear();
  };
  useEffect(() => {
    const timers = replySoundTimersRef.current;
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, []);

  /** Spar against a Bot from the drilled Line's final position, keeping the Line as history. */
  const sparVsBot = () => {
    navigateWithHandoff('bots', {
      fen: view.fen,
      pgn: movesToPgn(
        STARTING_FEN,
        session.plies.slice(0, session.ply).map((ply) => ply.san),
      ),
      orientation: course.side,
      sourceWorkspace: 'openings',
      label: `${course.name} — ${line?.name ?? 'Drilled Line'}`,
    });
  };

  const handleMove = (move: BoardMoveEvent) => {
    const next = submitDrillMove(session, move.san);
    setWrongMove(
      next.lastVerdict === 'wrong'
        ? { fen: move.fen, arrow: { orig: move.from, dest: move.to, brush: 'red' } }
        : null,
    );
    setSession(next);

    if (next.lastVerdict === 'wrong') {
      playChessSound('error', preferences.soundEnabled);
      return false;
    }
    // Any ply beyond the player's own move is the opponent's automatic reply.
    const reply = next.ply > session.ply + 1 ? next.plies[next.ply - 1] : undefined;
    if (reply) {
      // A follow-up move leaves this pending: the reply is already on the board.
      const timer = window.setTimeout(() => {
        replySoundTimersRef.current.delete(timer);
        const { soundEnabled } = useAppStore.getState().preferences;
        playChessSound(soundKindFromSan(reply.san), soundEnabled);
      }, REPLY_SOUND_DELAY_MS);
      replySoundTimersRef.current.add(timer);
    }
  };

  const retry = () => {
    setWrongMove(null);
    setSession((current) => retryDrillMove(current));
  };

  const hint = () => {
    setWrongMove(null);
    setSession((current) => requestDrillHint(retryDrillMove(current)));
  };

  const restart = () => {
    cancelReplySounds();
    reported.current = false;
    setWrongMove(null);
    setSession((current) => restartDrill(current));
  };

  return (
    <div className="board-layout" data-view="study">
      <div className="hint-board min-w-0">
        <ChessBoard
          fen={wrongMove?.fen ?? view.fen}
          orientation={orientation}
          interactive={!wrongMove && !view.isComplete}
          allowedColor={course.side}
          lastMove={wrongMove ? [wrongMove.arrow.orig, wrongMove.arrow.dest] : view.lastMove}
          arrows={wrongMove ? [wrongMove.arrow] : view.arrows}
          highlights={view.highlights}
          showCoordinates={preferences.showCoordinates}
          showSquareCoordinates={preferences.showSquareCoordinates}
          soundEnabled={preferences.soundEnabled}
          showControls
          ariaLabel={`${course.name} Drill Mode board`}
          onMove={handleMove}
          onOrientationChange={setOrientation}
          onToggleCoordinates={(next) => void setShowCoordinates(next)}
          onToggleSquareCoordinates={(next) => void setShowSquareCoordinates(next)}
          onToggleSound={(next) => void setSoundEnabled(next)}
        />
      </div>

      <section className="surface-card grid gap-4">
        <div>
          <span className="eyebrow">Drill Mode</span>
          <h2 className="text-xl">{line?.name}</h2>
          <p className="text-sm text-[var(--muted)]">
            Play {sideName}’s moves from memory. The opponent’s replies are played for you.
          </p>
        </div>

        <div
          className="feedback"
          data-tone={feedbackTone}
          role="status"
          aria-label="Drill feedback"
          aria-live="polite"
        >
          <p className="text-xs text-[var(--muted)]">
            Move {view.playerMovesPlayed} of {view.playerMovesTotal}
            {session.mistakes > 0 ? ` · ${session.mistakes} wrong` : ''}
            {session.assisted ? ' · hints used' : ''}
          </p>
          {view.isComplete ? (
            <p className="feedback-title mt-1 flex items-center gap-1.5 font-semibold">
              <CheckCircle2 size={16} aria-hidden="true" />
              Line drilled!
            </p>
          ) : session.lastVerdict === 'wrong' ? (
            <p className="mt-1 text-sm">
              <span className="feedback-title font-semibold">
                {session.rejectedSan} is not the move in this Line.
              </span>{' '}
              Retry, or ask for a hint.
            </p>
          ) : session.hintTier === 2 ? (
            <p className="feedback-title mt-1 text-sm">Hint: play the move shown by the arrow.</p>
          ) : session.hintTier === 1 ? (
            <p className="feedback-title mt-1 text-sm">Hint: move the highlighted piece.</p>
          ) : session.lastVerdict === 'correct' ? (
            <p className="mt-1 text-sm">
              <span className="feedback-title font-semibold">Correct.</span> {view.explanation}
            </p>
          ) : (
            <p className="mt-1 text-sm text-[var(--muted)]">Your move as {sideName}.</p>
          )}
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Drill controls">
          {wrongMove && (
            <button type="button" className="primary-btn" onClick={retry}>
              <Undo2 size={15} aria-hidden="true" />
              <span>Retry</span>
            </button>
          )}
          <button
            type="button"
            className="secondary-btn hint-btn"
            disabled={view.isComplete || session.hintTier >= 2}
            onClick={hint}
          >
            <Lightbulb size={15} aria-hidden="true" />
            <span>Hint</span>
          </button>
          <button type="button" className="quiet-btn" onClick={restart}>
            <RotateCcw size={15} aria-hidden="true" />
            <span>Restart Line</span>
          </button>
        </div>

        {view.isComplete && (
          <div
            className="feedback grid gap-2"
            data-tone="success"
            role="region"
            aria-label="Line drilled"
          >
            <p className="text-sm">
              You played every {sideName} move of “{line?.name}”
              {session.mistakes === 0 && !session.assisted
                ? ' without a mistake.'
                : ` with ${session.mistakes} wrong move${session.mistakes === 1 ? '' : 's'}${session.assisted ? ' and hints' : ''}.`}
            </p>
            <div className="flex flex-wrap gap-2">
              {onNextLine && (
                <button type="button" className="primary-btn" onClick={onNextLine}>
                  Drill next Line →
                </button>
              )}
              <button type="button" className="quiet-btn" onClick={restart}>
                Drill again
              </button>
              <button type="button" className="quiet-btn" onClick={sparVsBot}>
                <Swords size={15} aria-hidden="true" />
                <span>Spar vs. Bot</span>
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

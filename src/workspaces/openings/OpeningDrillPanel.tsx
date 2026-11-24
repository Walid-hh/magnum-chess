import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Lightbulb, RotateCcw, Swords, Undo2 } from 'lucide-react';
import { movesToPgn } from '../../bots';
import { ChessBoard, type BoardMoveEvent } from '../../components/board';
import { STARTING_FEN, type BoardArrow, type BoardOrientation } from '../../domain';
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
  const setSoundEnabled = useAppStore((s) => s.setSoundEnabled);
  const navigateWithHandoff = useAppStore((s) => s.navigateWithHandoff);

  const [session, setSession] = useState(() => createDrillSession(course, lineId));
  const [wrongMove, setWrongMove] = useState<WrongMove | null>(null);
  const [orientation, setOrientation] = useState<BoardOrientation>(course.side);
  const view = getDrillView(session);
  const line = course.lines.find((candidate) => candidate.id === lineId);
  const sideName = course.side === 'white' ? 'White' : 'Black';

  const reported = useRef(false);
  useEffect(() => {
    if (view.isComplete && !reported.current) {
      reported.current = true;
      onDrillCompleted(session);
    }
  }, [onDrillCompleted, session, view.isComplete]);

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
    reported.current = false;
    setWrongMove(null);
    setSession((current) => restartDrill(current));
  };

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,560px)_minmax(0,1fr)]">
      <ChessBoard
        fen={wrongMove?.fen ?? view.fen}
        orientation={orientation}
        interactive={!wrongMove && !view.isComplete}
        allowedColor={course.side}
        lastMove={wrongMove ? [wrongMove.arrow.orig, wrongMove.arrow.dest] : view.lastMove}
        arrows={wrongMove ? [wrongMove.arrow] : view.arrows}
        highlights={view.highlights}
        showCoordinates={preferences.showCoordinates}
        soundEnabled={preferences.soundEnabled}
        showControls
        ariaLabel={`${course.name} Drill Mode board`}
        onMove={handleMove}
        onOrientationChange={setOrientation}
        onToggleCoordinates={(next) => void setShowCoordinates(next)}
        onToggleSound={(next) => void setSoundEnabled(next)}
      />

      <section className="surface-card grid gap-4">
        <div>
          <span className="eyebrow">Drill Mode</span>
          <h2 className="text-xl">{line?.name}</h2>
          <p className="text-sm text-[var(--muted)]">
            Play {sideName}’s moves from memory. The opponent’s replies are played for you.
          </p>
        </div>

        <div
          className="rounded-lg border border-[var(--line)] bg-[var(--raised)] p-3"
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
            <p className="mt-1 flex items-center gap-1.5 font-semibold">
              <CheckCircle2 size={16} aria-hidden="true" className="text-[var(--gold)]" />
              Line drilled!
            </p>
          ) : session.lastVerdict === 'wrong' ? (
            <p className="mt-1 text-sm">
              <span className="font-semibold">
                {session.rejectedSan} is not the move in this Line.
              </span>{' '}
              Retry, or ask for a hint.
            </p>
          ) : session.hintTier === 2 ? (
            <p className="mt-1 text-sm">Hint: play the move shown by the arrow.</p>
          ) : session.hintTier === 1 ? (
            <p className="mt-1 text-sm">Hint: move the highlighted piece.</p>
          ) : session.lastVerdict === 'correct' ? (
            <p className="mt-1 text-sm">
              <span className="font-semibold">Correct.</span> {view.explanation}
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
            className="quiet-btn"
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
            className="grid gap-2 rounded-lg border border-[var(--gold)] p-3"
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

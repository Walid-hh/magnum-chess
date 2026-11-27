import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Lightbulb, RotateCcw, Search, SkipForward } from 'lucide-react';
import { ChessBoard, type BoardMoveEvent, type NavigationDirection } from '../components/board';
import { soundKindFromSan } from '../components/board/boardLogic';
import { movesToPgn } from '../bots/pgn';
import { SKILL_LEVELS, type BoardOrientation, type SkillLevel } from '../domain';
import { playChessSound } from '../lib/sound';
import {
  getAttemptResult,
  getHintShapes,
  getPuzzleHint,
  getPuzzleHistoryPositions,
  MIXED_FILTER,
  PUZZLE_THEME_INFO,
  PUZZLE_THEMES,
  submitPuzzleMove,
  type PuzzlePack,
  type PuzzleSession,
  type PuzzleTheme,
} from '../puzzles';
import { usePuzzleTrainer } from '../puzzles/usePuzzleTrainer';
import { useAppStore } from '../store/useAppStore';

const HINT_BUTTON_LABELS: readonly string[] = ['Hint: Concept', 'Hint: Piece', 'Hint: Move'];

function sideLabel(session: PuzzleSession): string {
  return session.playerColor === 'white' ? 'White' : 'Black';
}

const NO_SHAPES = { arrows: [], highlights: [] };

function feedbackFor(session: PuzzleSession, showingWrongMove: boolean) {
  if (session.status === 'solved') {
    const result = getAttemptResult(session);
    const detail =
      result === 'clean'
        ? 'Clean solve.'
        : result === 'assisted'
          ? 'Solved with the Hint Ladder.'
          : 'Solved after a wrong move.';
    return { tone: 'good', text: `Puzzle solved! ${detail}` };
  }
  if (showingWrongMove || session.lastVerdict === 'wrong') {
    return { tone: 'bad', text: 'Not the move. Try again or climb the Hint Ladder.' };
  }
  if (session.status === 'opponentToMove' || session.lastVerdict === 'correct') {
    return { tone: 'good', text: 'Correct! Keep going.' };
  }
  return { tone: 'neutral', text: `${sideLabel(session)} to move. Find the best move.` };
}

export function PuzzlesWorkspace() {
  const preferences = useAppStore((s) => s.preferences);
  const navigateWithHandoff = useAppStore((s) => s.navigateWithHandoff);
  const setShowCoordinates = useAppStore((s) => s.setShowCoordinates);
  const setShowSquareCoordinates = useAppStore((s) => s.setShowSquareCoordinates);
  const setSoundEnabled = useAppStore((s) => s.setSoundEnabled);
  const handoff = useAppStore((s) => s.handoff);
  const clearHandoff = useAppStore((s) => s.clearHandoff);
  const trainer = usePuzzleTrainer();
  const { session, filter, stats, setFilter } = trainer;
  // A manual board flip applies only to the Puzzle it was made on.
  const [flip, setFlip] = useState<{ puzzleId: string; orientation: BoardOrientation } | null>(
    null,
  );
  const boardOrientation =
    session && flip?.puzzleId === session.puzzle.id ? flip.orientation : session?.playerColor;

  useEffect(() => {
    // Handoffs this workspace sends (to Analysis) are not for it.
    if (!handoff || handoff.sourceWorkspace === 'puzzles') return;
    if (handoff.targetWorkspace && handoff.targetWorkspace !== 'puzzles') return;
    if (!handoff.puzzlePack && !handoff.puzzleTheme) return;
    const theme = (PUZZLE_THEMES as readonly string[]).includes(handoff.puzzleTheme ?? '')
      ? (handoff.puzzleTheme as PuzzleTheme)
      : 'all';
    setFilter({ ...MIXED_FILTER, pack: handoff.puzzlePack ?? 'mixed', theme });
    clearHandoff();
  }, [handoff, clearHandoff, setFilter]);

  // Cue the opponent's automatic reply: only a pending reply landing on the same attempt counts,
  // so loading, Retry and Next Puzzle stay silent.
  const previousSession = useRef(session);
  useEffect(() => {
    const previous = previousSession.current;
    previousSession.current = session;
    if (
      previous?.status !== 'opponentToMove' ||
      session?.puzzle !== previous.puzzle ||
      session.history.length !== previous.history.length + 1
    ) {
      return;
    }
    const reply = session.history.at(-1);
    if (reply) playChessSound(soundKindFromSan(reply.san), preferences.soundEnabled);
  }, [session, preferences.soundEnabled]);

  const handleMove = (move: BoardMoveEvent) => {
    const isWrong = Boolean(session && submitPuzzleMove(session, move.uci).lastVerdict === 'wrong');
    trainer.submitMove(move.uci, move.fen);
    if (isWrong) {
      playChessSound('error', preferences.soundEnabled);
      return false;
    }
    return true;
  };

  const hint = useMemo(() => (session ? getPuzzleHint(session) : null), [session]);
  const shapes = useMemo(
    () => (hint ? getHintShapes(hint) : { arrows: [], highlights: [] }),
    [hint],
  );

  // Review Ply is local and non-mutating; it belongs to the session it was set
  // on, so any new move, opponent reply, Retry or Next Puzzle snaps back to live.
  const [review, setReview] = useState<{ session: PuzzleSession; ply: number } | null>(null);
  const reviewPly = session && review?.session === session ? review.ply : null;
  const isViewingLive = reviewPly === null;
  const positions = useMemo(
    () => (session && !isViewingLive ? getPuzzleHistoryPositions(session) : null),
    [session, isViewingLive],
  );
  const totalPlies = session?.history.length ?? 0;
  const shownPly = reviewPly ?? totalPlies;
  const reviewPosition = positions && reviewPly !== null ? positions[reviewPly] : null;

  const onNavigate = useCallback(
    (direction: NavigationDirection) => {
      if (!session) return;
      const target =
        direction === 'start'
          ? 0
          : direction === 'prev'
            ? Math.max(0, shownPly - 1)
            : direction === 'next'
              ? Math.min(totalPlies, shownPly + 1)
              : totalPlies;
      if (target !== shownPly && (direction === 'prev' || direction === 'next')) {
        const landed = target > 0 ? session.history[target - 1] : undefined;
        playChessSound(landed ? soundKindFromSan(landed.san) : 'move', preferences.soundEnabled);
      }
      setReview(target >= totalPlies ? null : { session, ply: target });
    },
    [preferences.soundEnabled, session, shownPly, totalPlies],
  );

  const showingWrongMove = Boolean(session && trainer.displayFen !== session.fen);
  const solved = session?.status === 'solved';
  const puzzle = session?.puzzle;
  const revealThemes = solved || (hint?.tier ?? 0) >= 1;

  const openInAnalysis = () => {
    if (!session || !puzzle) return;
    navigateWithHandoff('analysis', {
      fen: session.fen,
      pgn: movesToPgn(
        puzzle.fen,
        session.history.map((move) => move.san),
      ),
      orientation: session.playerColor,
      sourceWorkspace: 'puzzles',
      label: puzzle.classic ? puzzle.classic.title : `Puzzle ${puzzle.id}`,
    });
  };

  const feedback = session ? feedbackFor(session, showingWrongMove) : null;

  return (
    <div className="grid gap-5">
      <div className="grid gap-1.5">
        <span className="eyebrow">Tactical Training</span>
        <h1 className="text-3xl tracking-tight sm:text-4xl">Puzzles</h1>
        <p className="text-[var(--muted)]">
          Solve tactical Puzzles filtered by Theme and Skill Level with a 3-tier Hint Ladder
          (Concept → Piece → Move).
        </p>
      </div>

      <section className="surface-card flex flex-wrap items-end gap-3" aria-label="Puzzle filters">
        <div className="grid gap-1" role="group" aria-label="Puzzle pack">
          <span className="eyebrow">Pack</span>
          <div className="flex gap-1.5">
            {(['mixed', 'classics'] as PuzzlePack[]).map((pack) => (
              <button
                key={pack}
                type="button"
                className="quiet-btn"
                aria-pressed={filter.pack === pack}
                onClick={() =>
                  trainer.setFilter(pack === 'mixed' ? MIXED_FILTER : { ...filter, pack })
                }
              >
                {pack === 'mixed' ? 'Mixed' : 'Classic Puzzles'}
              </button>
            ))}
          </div>
        </div>
        <label className="grid gap-1">
          <span className="eyebrow">Theme</span>
          <select
            className="quiet-btn"
            value={filter.theme}
            onChange={(e) =>
              trainer.setFilter({ ...filter, theme: e.target.value as PuzzleTheme | 'all' })
            }
          >
            <option value="all">All themes</option>
            {PUZZLE_THEMES.map((theme) => (
              <option key={theme} value={theme}>
                {PUZZLE_THEME_INFO[theme].label}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1">
          <span className="eyebrow">Skill Level</span>
          <select
            className="quiet-btn"
            value={filter.skillLevel}
            onChange={(e) =>
              trainer.setFilter({ ...filter, skillLevel: e.target.value as SkillLevel | 'all' })
            }
          >
            <option value="all">All Skill Levels</option>
            {SKILL_LEVELS.map((level) => (
              <option key={level} value={level}>
                {level}
              </option>
            ))}
          </select>
        </label>
        <span className="status-pill ml-auto">{trainer.poolSize} Puzzles</span>
      </section>

      {!session || !puzzle || !hint ? (
        <section className="surface-card">
          <p className="text-sm text-[var(--muted)]">
            No Puzzles match these filters. Try another Theme or Skill Level.
          </p>
        </section>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,560px)_minmax(0,1fr)]">
          <div className="grid gap-2">
            <ChessBoard
              fen={reviewPosition?.fen ?? trainer.displayFen ?? session.fen}
              orientation={boardOrientation ?? session.playerColor}
              onOrientationChange={(orientation) =>
                setFlip({ puzzleId: session.puzzle.id, orientation })
              }
              interactive={session.status === 'playing' && !showingWrongMove && isViewingLive}
              allowedColor={isViewingLive ? session.playerColor : 'none'}
              lastMove={reviewPosition ? reviewPosition.lastMove : (session.lastMove ?? undefined)}
              arrows={(isViewingLive ? shapes : NO_SHAPES).arrows}
              highlights={(isViewingLive ? shapes : NO_SHAPES).highlights}
              showCoordinates={preferences.showCoordinates}
              showSquareCoordinates={preferences.showSquareCoordinates}
              soundEnabled={preferences.soundEnabled}
              showControls
              showNavigation
              enableKeyboardNavigation
              canGoBack={shownPly > 0}
              canGoForward={!isViewingLive}
              onNavigate={onNavigate}
              ariaLabel="Puzzle board"
              onMove={handleMove}
              onToggleCoordinates={(next) => void setShowCoordinates(next)}
              onToggleSquareCoordinates={(next) => void setShowSquareCoordinates(next)}
              onToggleSound={(next) => void setSoundEnabled(next)}
            />
            {feedback && (
              <p
                role="status"
                aria-live="polite"
                className="rounded-lg border border-[var(--line)] bg-[var(--panel)] px-3 py-2 text-sm font-semibold"
                style={{
                  color:
                    feedback.tone === 'good'
                      ? 'var(--good)'
                      : feedback.tone === 'bad'
                        ? 'var(--bad)'
                        : 'var(--ink)',
                }}
              >
                {feedback.text}
              </p>
            )}
          </div>

          <div className="grid gap-4">
            <section className="surface-card grid gap-3" aria-label="Puzzle details">
              <div>
                <span className="eyebrow">{puzzle.classic ? 'Classic Puzzle' : 'Puzzle'}</span>
                <h2 className="text-xl">
                  {puzzle.classic ? puzzle.classic.title : `${sideLabel(session)} to play`}
                </h2>
                {puzzle.classic && (
                  <p className="text-sm text-[var(--muted)]">{puzzle.classic.event}</p>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                <span className="status-pill">Skill Level · {puzzle.skillLevel}</span>
                <span className="status-pill">Rating · {puzzle.rating}</span>
                {revealThemes &&
                  puzzle.themes.map((theme) => (
                    <span key={theme} className="status-pill">
                      {PUZZLE_THEME_INFO[theme].label}
                    </span>
                  ))}
              </div>
              {solved && puzzle.classic && (
                <p className="text-sm text-[var(--muted)]">{puzzle.classic.annotation}</p>
              )}
            </section>

            <section className="surface-card grid gap-3" aria-label="Hint Ladder">
              <div>
                <span className="eyebrow">Hint Ladder</span>
                <h2 className="text-xl">Concept → Piece → Move</h2>
              </div>
              {hint.tier > 0 && (
                <ol className="grid list-decimal gap-1.5 pl-5 text-sm text-[var(--muted)]">
                  <li>
                    <strong className="text-[var(--ink)]">Concept</strong> · {hint.concept}
                  </li>
                  {hint.tier >= 2 && (
                    <li>
                      <strong className="text-[var(--ink)]">Piece</strong> · Move the highlighted
                      piece{hint.square ? ` on ${hint.square}` : ''}.
                    </li>
                  )}
                  {hint.tier >= 3 && (
                    <li>
                      <strong className="text-[var(--ink)]">Move</strong> · Play {hint.san}.
                    </li>
                  )}
                </ol>
              )}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="primary-btn"
                  disabled={session.status !== 'playing' || hint.tier >= 3}
                  onClick={trainer.requestHint}
                >
                  <Lightbulb size={15} aria-hidden="true" />
                  <span>{HINT_BUTTON_LABELS[hint.tier] ?? 'All hints shown'}</span>
                </button>
                <button type="button" className="quiet-btn" onClick={trainer.retry}>
                  <RotateCcw size={15} aria-hidden="true" />
                  <span>Retry</span>
                </button>
                <button
                  type="button"
                  className={solved ? 'primary-btn' : 'quiet-btn'}
                  onClick={trainer.nextPuzzle}
                >
                  <SkipForward size={15} aria-hidden="true" />
                  <span>Next Puzzle</span>
                </button>
                <button type="button" className="quiet-btn" onClick={openInAnalysis}>
                  <Search size={15} aria-hidden="true" />
                  <span>Open in Analysis</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </button>
              </div>
            </section>

            <section className="surface-card grid gap-2" aria-label="Puzzle stats">
              <span className="eyebrow">Your Puzzle Stats</span>
              <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  ['Clean', stats.solvedClean],
                  ['Assisted', stats.solvedAssisted],
                  ['Streak', stats.currentStreak],
                  ['Best streak', stats.bestStreak],
                ].map(([label, value]) => (
                  <div key={label} className="grid gap-0.5">
                    <dt className="text-xs text-[var(--muted)]">{label}</dt>
                    <dd className="m-0 font-serif text-2xl">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}

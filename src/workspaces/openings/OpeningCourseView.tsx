import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import { Chess } from 'chess.js';
import { ArrowLeft, CheckCircle2, Microscope, Swords, Target } from 'lucide-react';
import { ChessBoard, type NavigationDirection } from '../../components/board';
import { soundKindFromSan } from '../../components/board/boardLogic';
import type { BoardOrientation, OpeningProgress, WorkspaceId } from '../../domain';
import { playChessSound } from '../../lib/sound';
import {
  createOpeningSession,
  getSessionView,
  goToPly,
  isLineCompleted,
  MOVE_BADGE_LABELS,
  moveLabel,
  navigateSession,
  type DrillSession,
  type OpeningCourse,
  type OpeningMoveStep,
  type OpeningSession,
  type QuizLineFilter,
} from '../../openings';
import { useAppStore } from '../../store/useAppStore';
import { BookmarkButton, CourseTags } from './CourseBadges';
import { OpeningDrillPanel } from './OpeningDrillPanel';
import { OpeningMoveQuizPanel } from './OpeningMoveQuizPanel';

type CourseMode = 'learn' | 'drill' | 'quiz' | 'model-game';

const MODE_OPTIONS: Array<{ value: CourseMode; label: string }> = [
  { value: 'learn', label: 'Learn Mode' },
  { value: 'drill', label: 'Drill Mode' },
  { value: 'quiz', label: 'Opening Move Quiz' },
  { value: 'model-game', label: 'Model Game' },
];

const MODE_EYEBROW: Record<CourseMode, string> = {
  learn: 'Learn Mode',
  drill: 'Drill Mode',
  quiz: 'Opening Move Quiz',
  'model-game': 'Learn Mode · Model Game',
};

/** The first Line not yet both learned and drilled, or the first Line when none is left. */
function resumeLineId(course: OpeningCourse, progress: OpeningProgress | undefined): string {
  const unfinished = course.lines.find(
    (line) =>
      !progress?.completedLineIds.includes(line.id) || !progress.drilledLineIds.includes(line.id),
  );
  return (unfinished ?? course.lines[0])?.id ?? '';
}

/** Why a Bot match cannot start after these moves, or null while the game can still be played. */
function finishedGameReason(plies: OpeningSession['plies']): string | null {
  const chess = new Chess();
  for (const ply of plies) chess.move(ply.san);
  if (!chess.isGameOver()) return null;
  const outcome = chess.isCheckmate() ? 'checkmate' : chess.isStalemate() ? 'stalemate' : 'a draw';
  return `This position is already ${outcome}, so there is no game left to play against a Bot.`;
}

export interface OpeningCourseViewProps {
  course: OpeningCourse;
  progress?: OpeningProgress;
  quizSaveFailed?: boolean;
  onBack: () => void;
  onToggleBookmark: () => void;
  onLineLearned: (lineId: string) => void;
  onDrillCompleted: (session: DrillSession) => void;
  /** Called with Opening Move Quiz questions the moment they are answered correctly. */
  onQuizMastered?: (questionIds: string[]) => void;
}

export function OpeningCourseView({
  course,
  progress,
  quizSaveFailed,
  onBack,
  onToggleBookmark,
  onLineLearned,
  onDrillCompleted,
  onQuizMastered,
}: OpeningCourseViewProps) {
  const preferences = useAppStore((s) => s.preferences);
  const setShowCoordinates = useAppStore((s) => s.setShowCoordinates);
  const setShowSquareCoordinates = useAppStore((s) => s.setShowSquareCoordinates);
  const setSoundEnabled = useAppStore((s) => s.setSoundEnabled);
  const navigateWithHandoff = useAppStore((s) => s.navigateWithHandoff);
  const savedCoursePosition = useAppStore((s) => s.openingCoursePositions[course.id]);
  const setOpeningCoursePosition = useAppStore((s) => s.setOpeningCoursePosition);

  const hasValidSavedPosition = Boolean(
    savedCoursePosition &&
    savedCoursePosition.ply > 0 &&
    course.lines.some((line) => line.id === savedCoursePosition.lineId),
  );
  const [mode, setMode] = useState<CourseMode>('learn');
  const [lineId, setLineId] = useState(() =>
    hasValidSavedPosition ? savedCoursePosition!.lineId : resumeLineId(course, progress),
  );
  const [session, setSession] = useState(() => {
    const initial = createOpeningSession(course, { kind: 'line', lineId });
    return hasValidSavedPosition ? goToPly(initial, savedCoursePosition!.ply) : initial;
  });
  /** True until saved progress arrives or the player picks a position, whichever comes first. */
  const [awaitingProgress, setAwaitingProgress] = useState(
    () => !progress && !hasValidSavedPosition,
  );
  const [orientation, setOrientation] = useState<BoardOrientation>(course.side);
  const [referenceTab, setReferenceTab] = useState<ReferenceTab>('plan');
  const [quizFilter, setQuizFilter] = useState<QuizLineFilter>('all');
  const [focusQuizFilter, setFocusQuizFilter] = useState(false);

  // Saved progress can load after the course opens: resume there unless the player already moved.
  if (awaitingProgress && progress) {
    setAwaitingProgress(false);
    const resumed = resumeLineId(course, progress);
    if (resumed !== lineId) {
      setLineId(resumed);
      setSession(createOpeningSession(course, { kind: 'line', lineId: resumed }));
    }
  }

  // Remember the player's current Learn Mode line + ply in session state so reopening/resuming
  // the Opening Course never resets an in-progress Line back to move zero.
  useEffect(() => {
    if (session.source.kind === 'line') {
      setOpeningCoursePosition(course.id, { lineId: session.source.lineId, ply: session.ply });
    }
  }, [course.id, session.source, session.ply, setOpeningCoursePosition]);

  const view = getSessionView(session);
  const sparBlockedReason = useMemo(
    () => finishedGameReason(session.plies.slice(0, session.ply)),
    [session.plies, session.ply],
  );
  const learnedLineIds = useMemo(
    () => new Set(progress?.completedLineIds ?? []),
    [progress?.completedLineIds],
  );
  const drilledLineIds = useMemo(
    () => new Set(progress?.drilledLineIds ?? []),
    [progress?.drilledLineIds],
  );
  const quizTotal = course.quiz?.length ?? 0;
  const quizMastered = useMemo(() => {
    const mastered = new Set(progress?.masteredQuizQuestionIds ?? []);
    return (course.quiz ?? []).filter((question) => mastered.has(question.id)).length;
  }, [course.quiz, progress?.masteredQuizQuestionIds]);
  const { source } = session;
  const activeLine =
    source.kind === 'line' ? course.lines.find((line) => line.id === source.lineId) : undefined;

  const step: OpeningMoveStep | undefined =
    activeLine && view.ply > 0 ? activeLine.moves[view.ply - 1] : undefined;

  const lineCompleted = isLineCompleted(session);
  const reportedLineIds = useRef(new Set<string>());
  useEffect(() => {
    if (!lineCompleted || !activeLine) {
      return;
    }
    if (learnedLineIds.has(activeLine.id) || reportedLineIds.current.has(activeLine.id)) {
      return;
    }
    reportedLineIds.current.add(activeLine.id);
    onLineLearned(activeLine.id);
  }, [activeLine, lineCompleted, learnedLineIds, onLineLearned]);

  const startQuiz = (filter: QuizLineFilter, focusFilter = false) => {
    setQuizFilter(filter);
    setFocusQuizFilter(focusFilter);
  };

  const selectMode = (next: CourseMode) => {
    if (next === mode) return;
    setAwaitingProgress(false);
    if (next === 'quiz') startQuiz('all');
    setMode(next);
    if (next === 'model-game') {
      setSession(createOpeningSession(course, { kind: 'model-game' }));
    } else if (next === 'learn') {
      setSession(createOpeningSession(course, { kind: 'line', lineId }));
    }
  };

  const selectLine = (nextLineId: string) => {
    setAwaitingProgress(false);
    setLineId(nextLineId);
    if (mode === 'learn') {
      setSession(createOpeningSession(course, { kind: 'line', lineId: nextLineId }));
    }
  };

  const lineIndex = course.lines.findIndex((line) => line.id === lineId);
  const nextLine = course.lines[lineIndex + 1];

  /** Cue for a single-step move, describing the move that led to the position now shown. */
  const playStepSound = useCallback(
    (next: OpeningSession) => {
      if (next.ply === session.ply) return;
      const san = next.plies[next.ply - 1]?.san ?? '';
      playChessSound(soundKindFromSan(san), preferences.soundEnabled);
    },
    [session.ply, preferences.soundEnabled],
  );

  const handleNavigate = useCallback(
    (direction: NavigationDirection) => {
      setAwaitingProgress(false);
      if (direction === 'prev' || direction === 'next') {
        playStepSound(navigateSession(session, direction));
      }
      setSession((current) => navigateSession(current, direction));
    },
    [session, playStepSound],
  );

  const selectPly = (ply: number) => {
    setAwaitingProgress(false);
    playStepSound(goToPly(session, ply));
    setSession((current) => goToPly(current, ply));
  };

  const handoffTo = (workspace: WorkspaceId) => {
    const sourceLabel = activeLine ? activeLine.name : `Model Game: ${course.modelGame.title}`;
    navigateWithHandoff(workspace, {
      fen: view.fen,
      pgn: view.pgn,
      orientation,
      sourceWorkspace: 'openings',
      label: `${course.name} — ${sourceLabel}`,
    });
  };

  const showingModelGame = mode === 'model-game';
  const handleQuestionMastered = useCallback(
    (questionId: string) => onQuizMastered?.([questionId]),
    [onQuizMastered],
  );

  return (
    <div className="grid gap-3.5">
      <header className="workspace-head">
        <button type="button" className="ghost-btn" onClick={onBack}>
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Opening Catalog</span>
        </button>
        <h1>{course.name}</h1>
        <BookmarkButton
          courseName={course.name}
          bookmarked={progress?.bookmarked ?? false}
          onToggle={onToggleBookmark}
        />
        <p className="workspace-head-meta" title={course.tagline}>
          {course.tagline}
        </p>
        <CourseTags course={course} />
      </header>

      <div className="study-bar">
        <span className="eyebrow">Opening Course · {MODE_EYEBROW[mode]}</span>
        <div className="segmented segmented-wrap" role="group" aria-label="Course mode">
          {MODE_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              className="segmented-btn"
              aria-pressed={mode === option.value}
              onClick={() => selectMode(option.value)}
            >
              {option.value === 'drill' && <Target size={15} aria-hidden="true" />}
              <span>{option.label}</span>
            </button>
          ))}
        </div>
        <p className="study-bar-progress">
          {learnedLineIds.size} / {course.lines.length} Lines learned · {drilledLineIds.size} /{' '}
          {course.lines.length} drilled
          {quizTotal > 0 && ` · Quiz: ${quizMastered} / ${quizTotal}`}
        </p>
      </div>

      {(mode === 'learn' || mode === 'drill') && (
        <div
          className="segmented segmented-wrap justify-self-start"
          role="group"
          aria-label="Lines"
        >
          {course.lines.map((line) => (
            <button
              key={line.id}
              type="button"
              className="segmented-btn text-sm"
              aria-pressed={lineId === line.id}
              onClick={() => selectLine(line.id)}
            >
              {learnedLineIds.has(line.id) && (
                <CheckCircle2 size={14} aria-label="Learned" className="text-[var(--success)]" />
              )}
              {drilledLineIds.has(line.id) && (
                <Target size={14} aria-label="Drilled" className="text-[var(--success)]" />
              )}
              <span>{line.name}</span>
            </button>
          ))}
        </div>
      )}

      {quizSaveFailed && (
        <p role="status" className="text-sm text-[var(--muted)]">
          Some quiz mastery could not be saved. You can keep practicing.
        </p>
      )}
      {mode === 'quiz' ? (
        <OpeningMoveQuizPanel
          key={quizFilter}
          course={course}
          lineFilter={quizFilter}
          focusLineFilter={focusQuizFilter}
          onLineFilterChange={(filter) => startQuiz(filter, true)}
          onQuestionMastered={handleQuestionMastered}
        />
      ) : mode === 'drill' ? (
        <OpeningDrillPanel
          key={lineId}
          course={course}
          lineId={lineId}
          onDrillCompleted={onDrillCompleted}
          onNextLine={nextLine ? () => selectLine(nextLine.id) : undefined}
        />
      ) : (
        <div className="board-layout" data-view="study">
          <ChessBoard
            fen={view.fen}
            orientation={orientation}
            interactive={false}
            lastMove={view.lastMove}
            arrows={view.arrows}
            highlights={view.highlights}
            showCoordinates={preferences.showCoordinates}
            showSquareCoordinates={preferences.showSquareCoordinates}
            soundEnabled={preferences.soundEnabled}
            enableKeyboardNavigation
            showControls
            showNavigation
            canGoBack={!view.isAtStart}
            canGoForward={!view.isAtEnd}
            ariaLabel={`${course.name} Learn Mode board`}
            onNavigate={handleNavigate}
            onOrientationChange={setOrientation}
            onToggleCoordinates={(next) => void setShowCoordinates(next)}
            onToggleSquareCoordinates={(next) => void setShowSquareCoordinates(next)}
            onToggleSound={(next) => void setSoundEnabled(next)}
          />

          <section className="surface-card grid gap-4">
            <div>
              <span className="eyebrow">{showingModelGame ? 'Model Game' : 'Line'}</span>
              {showingModelGame ? (
                <>
                  <h2 className="text-xl">{course.modelGame.title}</h2>
                  <p className="text-sm text-[var(--muted)]">
                    {course.modelGame.white} – {course.modelGame.black} · {course.modelGame.event}
                    {course.modelGame.year !== null ? `, ${course.modelGame.year}` : ''} ·{' '}
                    {course.modelGame.result}
                  </p>
                  <p className="mt-2 text-sm">{course.modelGame.summary}</p>
                </>
              ) : (
                <>
                  <h2 className="text-xl">{activeLine?.name}</h2>
                  <p className="text-sm text-[var(--muted)]">{activeLine?.summary}</p>
                </>
              )}
            </div>

            <div
              className="feedback"
              role="region"
              aria-label="Move explanation"
              aria-live="polite"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-[var(--muted)]">
                  Move {view.ply} of {view.totalPlies}
                  {lineCompleted ? ' · Line learned' : ''}
                </p>
                {step?.badge && (
                  <span className="move-badge">
                    <span className="badge-dot" aria-hidden="true" />
                    {MOVE_BADGE_LABELS[step.badge]}
                  </span>
                )}
              </div>
              {view.san ? (
                <>
                  <p className="mt-1 text-sm font-semibold text-[var(--muted)]">
                    {view.moveLabel} {view.san}
                  </p>
                  <p className="mt-1 text-base font-semibold">
                    {view.explanation ?? 'Continue stepping through the game.'}
                  </p>
                  {step?.details && (
                    <p className="mt-2 text-sm text-[var(--muted)]">{step.details}</p>
                  )}
                  {step?.whyNot && (
                    <div className="mt-3 border-t border-[var(--line)] pt-2">
                      <p className="text-xs font-semibold">Why not?</p>
                      <p className="mt-0.5 text-xs text-[var(--muted)]">{step.whyNot}</p>
                    </div>
                  )}
                </>
              ) : (
                <p className="mt-1 text-sm text-[var(--muted)]">
                  Step forward (→) to see each move and its purpose. ← / → step, ↑ / ↓ jump to the
                  start or end.
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-1" aria-label="Moves">
              {session.plies.map((ply, index) => (
                <button
                  key={index}
                  type="button"
                  className="quiet-btn min-h-[28px] px-2.5 py-1 font-mono text-[12px]"
                  aria-pressed={view.ply === index + 1}
                  onClick={() => selectPly(index + 1)}
                >
                  {moveLabel(index)} {ply.san}
                  {activeLine?.moves[index]?.badge && (
                    <span
                      className="badge-dot"
                      role="img"
                      aria-label={MOVE_BADGE_LABELS[activeLine.moves[index].badge]}
                      title={MOVE_BADGE_LABELS[activeLine.moves[index].badge]}
                    />
                  )}
                </button>
              ))}
            </div>

            {mode === 'learn' && lineCompleted && activeLine && quizTotal > 0 && (
              <div className="border-t border-[var(--line)] pt-3">
                <button
                  type="button"
                  className="primary-btn"
                  onClick={() => {
                    startQuiz(activeLine.id, true);
                    setMode('quiz');
                  }}
                >
                  Quiz this Line →
                </button>
              </div>
            )}

            <div className="flex flex-wrap gap-2 border-t border-[var(--line)] pt-3">
              <button
                type="button"
                className="quiet-btn"
                disabled={sparBlockedReason !== null}
                title={sparBlockedReason ?? undefined}
                onClick={() => handoffTo('bots')}
              >
                <Swords size={15} aria-hidden="true" />
                <span>Spar vs. Bot</span>
              </button>
              <button type="button" className="quiet-btn" onClick={() => handoffTo('analysis')}>
                <Microscope size={15} aria-hidden="true" />
                <span>Open in Analysis</span>
              </button>
            </div>
          </section>
        </div>
      )}

      {(mode === 'learn' || mode === 'model-game') && (
        <OpeningReference course={course} tab={referenceTab} onTabChange={setReferenceTab} />
      )}
    </div>
  );
}

type ReferenceTab = 'plan' | 'pieces' | 'counterplay' | 'history';

const REFERENCE_TABS: Array<{ value: ReferenceTab; label: string }> = [
  { value: 'plan', label: 'Plan' },
  { value: 'pieces', label: 'Piece Placement' },
  { value: 'counterplay', label: 'Counterplay & Traps' },
  { value: 'history', label: 'History' },
];

interface OpeningReferenceProps {
  course: OpeningCourse;
  tab: ReferenceTab;
  onTabChange: (tab: ReferenceTab) => void;
}

/** The Opening Course's reference card: its Plan, piece placement, counterplay and history. */
function OpeningReference({ course, tab, onTabChange }: OpeningReferenceProps) {
  const id = useId();
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const activeIndex = REFERENCE_TABS.findIndex((option) => option.value === tab);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const last = REFERENCE_TABS.length - 1;
    const target =
      event.key === 'ArrowRight'
        ? activeIndex === last
          ? 0
          : activeIndex + 1
        : event.key === 'ArrowLeft'
          ? activeIndex === 0
            ? last
            : activeIndex - 1
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? last
              : null;
    if (target === null) return;
    event.preventDefault();
    // Stop the board's own arrow-key navigation from also handling the key.
    event.stopPropagation();
    onTabChange(REFERENCE_TABS[target]!.value);
    tabRefs.current[target]?.focus();
  };

  return (
    <section className="surface-card grid p-0" aria-label="Opening reference">
      <div
        className="ref-tabs"
        role="tablist"
        aria-label="Opening reference"
        onKeyDown={handleKeyDown}
      >
        {REFERENCE_TABS.map((option, index) => (
          <button
            key={option.value}
            ref={(element) => {
              tabRefs.current[index] = element;
            }}
            type="button"
            role="tab"
            id={`${id}-tab-${option.value}`}
            className="ref-tab"
            aria-selected={tab === option.value}
            aria-controls={`${id}-panel`}
            tabIndex={tab === option.value ? 0 : -1}
            onClick={() => onTabChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
      <div
        className="ref-panel grid gap-4 px-[18px] py-4"
        role="tabpanel"
        id={`${id}-panel`}
        aria-labelledby={`${id}-tab-${tab}`}
        tabIndex={0}
      >
        <ReferencePanel course={course} tab={tab} />
      </div>
    </section>
  );
}

function ReferencePanel({ course, tab }: { course: OpeningCourse; tab: ReferenceTab }) {
  const { plan, history } = course;
  switch (tab) {
    case 'plan':
      return (
        <>
          <p>{plan.summary}</p>
          <div className="grid gap-4 md:grid-cols-3">
            <ReferenceList heading="Strategic goals" items={plan.strategicGoals} />
            <ReferenceBlock heading="Pawn structure" text={plan.pawnStructure} />
            <ReferenceList heading="Key ideas" items={plan.keyIdeas} />
          </div>
        </>
      );
    case 'pieces':
      return <ReferenceList heading="Where the pieces belong" items={plan.piecePlacement} />;
    case 'counterplay':
      return (
        <div className="grid gap-4 md:grid-cols-2">
          <ReferenceList heading="Opponent counterplay" items={plan.opponentCounterplay} />
          <ReferenceList heading="Common mistakes & traps" items={plan.commonMistakes} />
        </div>
      );
    case 'history':
      return history ? (
        <div className="grid gap-4 md:grid-cols-3">
          <ReferenceBlock heading="Origin" text={history.origin} />
          <ReferenceBlock heading="Era & masters" text={history.eraAndMasters} />
          <ReferenceBlock heading="Modern role" text={history.modernRole} />
        </div>
      ) : (
        <ReferenceEmpty />
      );
  }
}

function ReferenceList({ heading, items }: { heading: string; items?: string[] }) {
  return (
    <div>
      <h3 className="font-semibold">{heading}</h3>
      {items?.length ? (
        <ul className="mt-1 list-disc pl-5 text-sm text-[var(--muted)]">
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      ) : (
        <ReferenceEmpty />
      )}
    </div>
  );
}

function ReferenceBlock({ heading, text }: { heading: string; text: string }) {
  return (
    <div>
      <h3 className="font-semibold">{heading}</h3>
      <p className="mt-1 text-sm text-[var(--muted)]">{text}</p>
    </div>
  );
}

function ReferenceEmpty() {
  return (
    <p className="mt-1 text-sm text-[var(--muted)]">Not yet covered in this Opening Course.</p>
  );
}

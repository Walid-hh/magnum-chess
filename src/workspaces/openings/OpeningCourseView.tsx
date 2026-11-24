import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Microscope,
  Swords,
  Target,
} from 'lucide-react';
import { ChessBoard, type NavigationDirection } from '../../components/board';
import type { BoardOrientation, OpeningProgress, WorkspaceId } from '../../domain';
import {
  createOpeningSession,
  getSessionView,
  goToPly,
  isLineCompleted,
  moveLabel,
  navigateSession,
  type DrillSession,
  type OpeningCourse,
} from '../../openings';
import { useAppStore } from '../../store/useAppStore';
import { BookmarkButton, CourseTags } from './CourseBadges';
import { OpeningDrillPanel } from './OpeningDrillPanel';

type CourseMode = 'learn' | 'drill' | 'model-game';

const MODE_OPTIONS: Array<{ value: CourseMode; label: string }> = [
  { value: 'learn', label: 'Learn Mode' },
  { value: 'drill', label: 'Drill Mode' },
  { value: 'model-game', label: 'Model Game' },
];

const MODE_EYEBROW: Record<CourseMode, string> = {
  learn: 'Learn Mode',
  drill: 'Drill Mode',
  'model-game': 'Learn Mode · Model Game',
};

export interface OpeningCourseViewProps {
  course: OpeningCourse;
  progress?: OpeningProgress;
  onBack: () => void;
  onToggleBookmark: () => void;
  onLineLearned: (lineId: string) => void;
  onDrillCompleted: (session: DrillSession) => void;
}

export function OpeningCourseView({
  course,
  progress,
  onBack,
  onToggleBookmark,
  onLineLearned,
  onDrillCompleted,
}: OpeningCourseViewProps) {
  const preferences = useAppStore((s) => s.preferences);
  const setShowCoordinates = useAppStore((s) => s.setShowCoordinates);
  const setSoundEnabled = useAppStore((s) => s.setSoundEnabled);
  const setHandoff = useAppStore((s) => s.setHandoff);
  const setWorkspace = useAppStore((s) => s.setWorkspace);

  const [mode, setMode] = useState<CourseMode>('learn');
  const [lineId, setLineId] = useState(course.lines[0]?.id ?? '');
  const [session, setSession] = useState(() => createOpeningSession(course));
  const [orientation, setOrientation] = useState<BoardOrientation>(course.side);

  const view = getSessionView(session);
  const learnedLineIds = useMemo(
    () => new Set(progress?.completedLineIds ?? []),
    [progress?.completedLineIds],
  );
  const drilledLineIds = useMemo(
    () => new Set(progress?.drilledLineIds ?? []),
    [progress?.drilledLineIds],
  );
  const { source } = session;
  const activeLine =
    source.kind === 'line' ? course.lines.find((line) => line.id === source.lineId) : undefined;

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

  const selectMode = (next: CourseMode) => {
    setMode(next);
    if (next === 'model-game') {
      setSession(createOpeningSession(course, { kind: 'model-game' }));
    } else if (next === 'learn') {
      setSession(createOpeningSession(course, { kind: 'line', lineId }));
    }
  };

  const selectLine = (nextLineId: string) => {
    setLineId(nextLineId);
    if (mode === 'learn') {
      setSession(createOpeningSession(course, { kind: 'line', lineId: nextLineId }));
    }
  };

  const lineIndex = course.lines.findIndex((line) => line.id === lineId);
  const nextLine = course.lines[lineIndex + 1];

  const handleNavigate = useCallback((direction: NavigationDirection) => {
    setSession((current) => navigateSession(current, direction));
  }, []);

  const handoffTo = (workspace: WorkspaceId) => {
    const sourceLabel = activeLine ? activeLine.name : `Model Game: ${course.modelGame.title}`;
    setHandoff({
      fen: view.fen,
      pgn: view.pgn,
      orientation,
      sourceWorkspace: 'openings',
      label: `${course.name} — ${sourceLabel}`,
    });
    setWorkspace(workspace);
  };

  const showingModelGame = mode === 'model-game';

  return (
    <div className="grid gap-5">
      <div className="grid gap-2">
        <div>
          <button type="button" className="quiet-btn" onClick={onBack}>
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Opening Catalog</span>
          </button>
        </div>
        <span className="eyebrow">Opening Course · {MODE_EYEBROW[mode]}</span>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl tracking-tight sm:text-4xl">{course.name}</h1>
          <BookmarkButton
            courseName={course.name}
            bookmarked={progress?.bookmarked ?? false}
            onToggle={onToggleBookmark}
          />
        </div>
        <CourseTags course={course} />
        <p className="text-[var(--muted)]">{course.tagline}</p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Course mode">
          {MODE_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              className="quiet-btn"
              aria-pressed={mode === option.value}
              onClick={() => selectMode(option.value)}
            >
              {option.value === 'drill' && <Target size={15} aria-hidden="true" />}
              <span>{option.label}</span>
            </button>
          ))}
        </div>
        <p className="text-xs text-[var(--muted)]">
          {learnedLineIds.size} / {course.lines.length} Lines learned · {drilledLineIds.size} /{' '}
          {course.lines.length} drilled
        </p>
      </div>

      {!showingModelGame && (
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Lines">
          {course.lines.map((line) => (
            <button
              key={line.id}
              type="button"
              className="quiet-btn text-sm"
              aria-pressed={lineId === line.id}
              onClick={() => selectLine(line.id)}
            >
              {learnedLineIds.has(line.id) && (
                <CheckCircle2 size={14} aria-label="Learned" className="text-[var(--gold)]" />
              )}
              {drilledLineIds.has(line.id) && (
                <Target size={14} aria-label="Drilled" className="text-[var(--gold)]" />
              )}
              <span>{line.name}</span>
            </button>
          ))}
        </div>
      )}

      {mode === 'drill' ? (
        <OpeningDrillPanel
          key={lineId}
          course={course}
          lineId={lineId}
          onDrillCompleted={onDrillCompleted}
          onNextLine={nextLine ? () => selectLine(nextLine.id) : undefined}
        />
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,560px)_minmax(0,1fr)]">
          <ChessBoard
            fen={view.fen}
            orientation={orientation}
            interactive={false}
            lastMove={view.lastMove}
            arrows={view.arrows}
            highlights={view.highlights}
            showCoordinates={preferences.showCoordinates}
            soundEnabled={preferences.soundEnabled}
            enableKeyboardNavigation
            showControls
            ariaLabel={`${course.name} Learn Mode board`}
            onNavigate={handleNavigate}
            onOrientationChange={setOrientation}
            onToggleCoordinates={(next) => void setShowCoordinates(next)}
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
              className="rounded-lg border border-[var(--line)] bg-[var(--raised)] p-3"
              role="region"
              aria-label="Move explanation"
              aria-live="polite"
            >
              <p className="text-xs text-[var(--muted)]">
                Move {view.ply} of {view.totalPlies}
                {lineCompleted ? ' · Line learned' : ''}
              </p>
              {view.san ? (
                <>
                  <p className="mt-1 font-semibold">
                    {view.moveLabel} {view.san}
                  </p>
                  <p className="mt-1 text-sm">
                    {view.explanation ?? 'Continue stepping through the game.'}
                  </p>
                </>
              ) : (
                <p className="mt-1 text-sm text-[var(--muted)]">
                  Step forward (→) to see each move and its purpose. ← / → step, ↑ / ↓ jump to the
                  start or end.
                </p>
              )}
            </div>

            <div
              className="flex flex-wrap items-center gap-2"
              role="group"
              aria-label="Move navigation"
            >
              <button
                type="button"
                className="quiet-btn"
                aria-label="Go to start"
                disabled={view.isAtStart}
                onClick={() => handleNavigate('start')}
              >
                <ChevronFirst size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="quiet-btn"
                aria-label="Previous move"
                disabled={view.isAtStart}
                onClick={() => handleNavigate('prev')}
              >
                <ChevronLeft size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="primary-btn"
                aria-label="Next move"
                disabled={view.isAtEnd}
                onClick={() => handleNavigate('next')}
              >
                <ChevronRight size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="quiet-btn"
                aria-label="Go to end"
                disabled={view.isAtEnd}
                onClick={() => handleNavigate('end')}
              >
                <ChevronLast size={16} aria-hidden="true" />
              </button>
            </div>

            <div className="flex flex-wrap gap-1" aria-label="Moves">
              {session.plies.map((ply, index) => (
                <button
                  key={index}
                  type="button"
                  className="quiet-btn min-h-0 px-2 py-1 text-xs"
                  aria-pressed={view.ply === index + 1}
                  onClick={() => setSession((current) => goToPly(current, index + 1))}
                >
                  {moveLabel(index)} {ply.san}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-2 border-t border-[var(--line)] pt-3">
              <button type="button" className="quiet-btn" onClick={() => handoffTo('bots')}>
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

      <section className="surface-card grid gap-3" aria-label="Plan">
        <div>
          <span className="eyebrow">Plan</span>
          <p className="mt-1">{course.plan.summary}</p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <h3 className="font-semibold">Strategic goals</h3>
            <ul className="mt-1 list-disc pl-5 text-sm text-[var(--muted)]">
              {course.plan.strategicGoals.map((goal) => (
                <li key={goal}>{goal}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="font-semibold">Pawn structure</h3>
            <p className="mt-1 text-sm text-[var(--muted)]">{course.plan.pawnStructure}</p>
          </div>
          <div>
            <h3 className="font-semibold">Key ideas</h3>
            <ul className="mt-1 list-disc pl-5 text-sm text-[var(--muted)]">
              {course.plan.keyIdeas.map((idea) => (
                <li key={idea}>{idea}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}

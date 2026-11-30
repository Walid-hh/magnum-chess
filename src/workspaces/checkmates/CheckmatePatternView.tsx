import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import { ArrowLeft, Bookmark, BookmarkCheck, Microscope, Swords, Target } from 'lucide-react';
import {
  buildModelGameTimeline,
  buildWalkthroughTimeline,
  CHECKMATE_CATEGORY_LABELS,
  type CheckmatePattern,
  type CheckmateTimelinePosition,
} from '../../checkmates';
import { ChessBoard, type NavigationDirection } from '../../components/board';
import { soundKindFromSan } from '../../components/board/boardLogic';
import type { BoardOrientation, CheckmateProgress, WorkspaceId } from '../../domain';
import type { EngineAdapter } from '../../engine';
import { playChessSound } from '../../lib/sound';
import { useAppStore } from '../../store/useAppStore';
import { CheckmateDrillPanel, type CheckmateDrillPosition } from './CheckmateDrillPanel';

type PatternMode = 'learn' | 'drill';

const MODE_OPTIONS: Array<{ value: PatternMode; label: string }> = [
  { value: 'learn', label: 'Learn Mode' },
  { value: 'drill', label: 'Drill Mode' },
];

type ReferenceTab = 'how' | 'why' | 'defense' | 'model-game';

const REFERENCE_TABS: Array<{ value: ReferenceTab; label: string }> = [
  { value: 'how', label: 'How it works' },
  { value: 'why', label: 'Why it works' },
  { value: 'defense', label: 'Defense & Spotting it early' },
  { value: 'model-game', label: 'Model Game' },
];

/** Category, Skill Level and training progress pills for a Checkmate Pattern. */
export function CheckmateTags({
  pattern,
  progress,
}: {
  pattern: CheckmatePattern;
  progress?: CheckmateProgress;
}) {
  const tagClass = 'rounded-full border border-[var(--line)] px-2 py-0.5 text-[11px] font-semibold';
  const drilled =
    pattern.drill.length > 0 &&
    pattern.drill.every(({ id }) => progress?.drilledExerciseIds.includes(id));
  return (
    <div className="flex flex-wrap gap-1.5">
      <span className={`${tagClass} text-[var(--muted)]`}>
        {CHECKMATE_CATEGORY_LABELS[pattern.category]}
      </span>
      <span className={`${tagClass} text-[var(--muted)]`}>{pattern.skillLevel}</span>
      {progress?.learned && <span className={`${tagClass} text-[var(--good)]`}>Learned</span>}
      {drilled && <span className={`${tagClass} text-[var(--good)]`}>Drilled</span>}
    </div>
  );
}

export function PatternBookmarkButton({
  patternName,
  bookmarked,
  onToggle,
}: {
  patternName: string;
  bookmarked: boolean;
  onToggle: () => void;
}) {
  const label = `${bookmarked ? 'Remove bookmark' : 'Bookmark'} ${patternName}`;
  return (
    <button
      type="button"
      className={`quiet-btn ${bookmarked ? 'border-[var(--gold)] text-[var(--gold)]' : ''}`}
      aria-label={label}
      title={label}
      onClick={onToggle}
    >
      {bookmarked ? (
        <BookmarkCheck size={15} aria-hidden="true" />
      ) : (
        <Bookmark size={15} aria-hidden="true" />
      )}
    </button>
  );
}

/** "12." for a White move and "12…" for a Black move, read from the position before it. */
function moveNumber(fenBefore: string): string {
  const fields = fenBefore.split(' ');
  return `${fields[5]}${fields[1] === 'w' ? '.' : '…'}`;
}

export interface CheckmatePatternViewProps {
  pattern: CheckmatePattern;
  progress?: CheckmateProgress;
  /** The workspace's engine for live Drill Mode, or null when none is available. */
  getEngine: () => EngineAdapter | null;
  onBack: () => void;
  onToggleBookmark: () => void;
  /** Called once the Learn Mode walkthrough reaches the checkmate move. */
  onPatternLearned: () => void;
  onExerciseCompleted: (exerciseId: string) => void;
}

export function CheckmatePatternView({
  pattern,
  progress,
  getEngine,
  onBack,
  onToggleBookmark,
  onPatternLearned,
  onExerciseCompleted,
}: CheckmatePatternViewProps) {
  const preferences = useAppStore((s) => s.preferences);
  const setShowCoordinates = useAppStore((s) => s.setShowCoordinates);
  const setShowSquareCoordinates = useAppStore((s) => s.setShowSquareCoordinates);
  const setSoundEnabled = useAppStore((s) => s.setSoundEnabled);
  const navigateWithHandoff = useAppStore((s) => s.navigateWithHandoff);

  const walkthrough = useMemo(() => buildWalkthroughTimeline(pattern), [pattern]);
  const modelGame = useMemo(() => buildModelGameTimeline(pattern), [pattern]);

  const [mode, setMode] = useState<PatternMode>('learn');
  const [tab, setTab] = useState<ReferenceTab>('how');
  // Each timeline keeps its own place, so leaving the Model Game returns to the walkthrough.
  const [walkthroughPly, setWalkthroughPly] = useState(0);
  const [modelPly, setModelPly] = useState(0);
  const [orientation, setOrientation] = useState<BoardOrientation>(pattern.side);
  const [drillState, setDrillState] = useState<CheckmateDrillPosition>(() => {
    const startFen = pattern.drill[0]?.startFen ?? pattern.thumbnail.fen;
    const side = pattern.drill[0]?.side ?? pattern.side;
    return { fen: startFen, startFen, side, isComplete: false };
  });

  const showingModelGame = tab === 'model-game' && modelGame !== null;
  const { positions } = showingModelGame ? modelGame : walkthrough;
  const ply = showingModelGame ? modelPly : walkthroughPly;
  const setPly = showingModelGame ? setModelPly : setWalkthroughPly;
  const position = positions[ply]!;
  const totalPlies = positions.length - 1;

  const reachedMate = mode === 'learn' && !showingModelGame && position.isCheckmate;
  const reportedForCurrentVisit = useRef(false);
  useEffect(() => {
    if (!reachedMate) {
      reportedForCurrentVisit.current = false;
      return;
    }
    if (progress?.learned || reportedForCurrentVisit.current) return;
    reportedForCurrentVisit.current = true;
    onPatternLearned();
  }, [reachedMate, progress?.learned, onPatternLearned]);

  /** A single step sounds the move that led to the position now shown. */
  const stepTo = useCallback(
    (next: number) => {
      if (next === ply) return;
      playChessSound(soundKindFromSan(positions[next]?.san ?? ''), preferences.soundEnabled);
      setPly(next);
    },
    [ply, positions, preferences.soundEnabled, setPly],
  );

  const handleNavigate = useCallback(
    (direction: NavigationDirection) => {
      const next = {
        start: 0,
        prev: Math.max(0, ply - 1),
        next: Math.min(totalPlies, ply + 1),
        end: totalPlies,
      }[direction];
      if (direction === 'prev' || direction === 'next') {
        stepTo(next);
      } else {
        setPly(next);
      }
    },
    [ply, totalPlies, stepTo, setPly],
  );

  const handoffTo = (workspace: WorkspaceId) => {
    const shown =
      mode === 'drill'
        ? { fen: drillState.fen, startFen: drillState.startFen, isMate: drillState.isComplete }
        : {
            fen: position.fen,
            startFen: positions[0]!.fen,
            isMate: position.isCheckmate,
          };
    // A Bot game cannot start from a finished position, so practise from the setup instead.
    const restartFromSetup = workspace === 'bots' && shown.isMate;
    navigateWithHandoff(workspace, {
      fen: restartFromSetup ? shown.startFen : shown.fen,
      orientation: mode === 'drill' ? drillState.side : pattern.side,
      sourceWorkspace: 'checkmates',
      label: pattern.name,
    });
  };

  const drilledCount = pattern.drill.filter(({ id }) =>
    progress?.drilledExerciseIds.includes(id),
  ).length;

  return (
    <div className="grid gap-5">
      <div className="grid gap-2">
        <div>
          <button type="button" className="quiet-btn" onClick={onBack}>
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Checkmate Catalog</span>
          </button>
        </div>
        <span className="eyebrow">
          Checkmate Pattern · {mode === 'drill' ? 'Drill Mode' : 'Learn Mode'}
          {mode === 'learn' && showingModelGame ? ' · Model Game' : ''}
        </span>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl tracking-tight sm:text-4xl">{pattern.name}</h1>
          <PatternBookmarkButton
            patternName={pattern.name}
            bookmarked={progress?.bookmarked ?? false}
            onToggle={onToggleBookmark}
          />
        </div>
        <CheckmateTags pattern={pattern} progress={progress} />
        <p className="text-[var(--muted)]">{pattern.tagline}</p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Pattern mode">
          {MODE_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              className="quiet-btn"
              aria-pressed={mode === option.value}
              onClick={() => setMode(option.value)}
            >
              {option.value === 'drill' && <Target size={15} aria-hidden="true" />}
              <span>{option.label}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" className="quiet-btn" onClick={() => handoffTo('analysis')}>
            <Microscope size={15} aria-hidden="true" />
            <span>Open in Analysis</span>
          </button>
          <button type="button" className="quiet-btn" onClick={() => handoffTo('bots')}>
            <Swords size={15} aria-hidden="true" />
            <span>Practice vs Bot</span>
          </button>
        </div>
        <p className="text-xs text-[var(--muted)]">
          {progress?.learned ? 'Learned' : 'Not learned yet'} · {drilledCount} /{' '}
          {pattern.drill.length} exercises drilled
        </p>
      </div>

      {mode === 'drill' ? (
        <CheckmateDrillPanel
          pattern={pattern}
          drilledExerciseIds={progress?.drilledExerciseIds ?? []}
          getEngine={getEngine}
          onExerciseCompleted={onExerciseCompleted}
          onPositionChange={setDrillState}
        />
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,560px)_minmax(0,1fr)]">
          <ChessBoard
            fen={position.fen}
            orientation={orientation}
            interactive={false}
            lastMove={position.lastMove}
            arrows={position.arrows}
            highlights={position.highlights}
            showCoordinates={preferences.showCoordinates}
            showSquareCoordinates={preferences.showSquareCoordinates}
            soundEnabled={preferences.soundEnabled}
            enableKeyboardNavigation
            showControls
            showNavigation
            canGoBack={ply > 0}
            canGoForward={ply < totalPlies}
            ariaLabel={`${pattern.name} Learn Mode board`}
            onNavigate={handleNavigate}
            onOrientationChange={setOrientation}
            onToggleCoordinates={(next) => void setShowCoordinates(next)}
            onToggleSquareCoordinates={(next) => void setShowSquareCoordinates(next)}
            onToggleSound={(next) => void setSoundEnabled(next)}
          />

          <div className="grid min-w-0 gap-4">
            <Walkthrough
              pattern={pattern}
              showingModelGame={showingModelGame}
              positions={positions}
              ply={ply}
              onSelectPly={stepTo}
            />
            <PatternReference
              pattern={pattern}
              tab={tab}
              onTabChange={setTab}
              tabs={REFERENCE_TABS.filter(({ value }) => value !== 'model-game' || modelGame)}
            />
          </div>
        </div>
      )}
    </div>
  );
}

interface WalkthroughProps {
  pattern: CheckmatePattern;
  showingModelGame: boolean;
  positions: CheckmateTimelinePosition[];
  ply: number;
  onSelectPly: (ply: number) => void;
}

/** The notes and move list of whichever timeline is on the Learn Mode board. */
function Walkthrough({ pattern, showingModelGame, positions, ply, onSelectPly }: WalkthroughProps) {
  const position = positions[ply]!;
  const labelFor = (index: number) => moveNumber(positions[index - 1]!.fen);
  return (
    <section className="surface-card grid gap-4">
      <div>
        <span className="eyebrow">{showingModelGame ? 'Model Game' : 'Walkthrough'}</span>
        <h2 className="text-xl">
          {showingModelGame ? pattern.modelGame!.title : pattern.thumbnail.caption}
        </h2>
      </div>

      <div
        className="rounded-lg border border-[var(--line)] bg-[var(--raised)] p-3"
        role="region"
        aria-label="Move explanation"
        aria-live="polite"
      >
        <p className="text-xs text-[var(--muted)]">
          Move {ply} of {positions.length - 1}
          {position.isCheckmate ? ' · Checkmate' : ''}
        </p>
        {position.san && (
          <p className="mt-1 text-sm font-semibold text-[var(--muted)]">
            {labelFor(ply)} {position.san}
          </p>
        )}
        <p className={`mt-1 ${position.san ? 'text-base font-semibold' : 'text-sm'}`}>
          {position.explanation || 'Continue stepping through the game.'}
        </p>
        {position.details && <p className="mt-2 text-sm text-[var(--muted)]">{position.details}</p>}
        {ply === 0 && (
          <p className="mt-2 text-xs text-[var(--muted)]">
            Step forward (→) to see each move and its purpose. ← / → step, ↑ / ↓ jump to the start
            or end.
          </p>
        )}
      </div>

      <div className="flex flex-wrap gap-1" aria-label="Moves">
        {positions.slice(1).map((entry, index) => (
          <button
            key={index}
            type="button"
            className="quiet-btn min-h-0 px-2 py-1 text-xs"
            aria-pressed={ply === index + 1}
            onClick={() => onSelectPly(index + 1)}
          >
            {labelFor(index + 1)} {entry.san}
          </button>
        ))}
      </div>
    </section>
  );
}

interface PatternReferenceProps {
  pattern: CheckmatePattern;
  tabs: typeof REFERENCE_TABS;
  tab: ReferenceTab;
  onTabChange: (tab: ReferenceTab) => void;
}

/** The Checkmate Pattern's reference card: how and why it works, defense and Model Game. */
function PatternReference({ pattern, tabs, tab, onTabChange }: PatternReferenceProps) {
  const id = useId();
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const activeIndex = tabs.findIndex((option) => option.value === tab);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const last = tabs.length - 1;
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
    onTabChange(tabs[target]!.value);
    tabRefs.current[target]?.focus();
  };

  return (
    <section className="surface-card grid p-0" aria-label="Pattern reference">
      <div
        className="ref-tabs"
        style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}
        role="tablist"
        aria-label="Pattern reference"
        onKeyDown={handleKeyDown}
      >
        {tabs.map((option, index) => (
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
        <ReferencePanel pattern={pattern} tab={tab} />
      </div>
    </section>
  );
}

function ReferencePanel({ pattern, tab }: { pattern: CheckmatePattern; tab: ReferenceTab }) {
  const { explanation, modelGame } = pattern;
  switch (tab) {
    case 'how':
      return (
        <>
          <p>{explanation.howItWorks}</p>
          <ReferenceList heading="Mating pieces" items={pattern.matingPieces} />
          {explanation.keySquares && (
            <ReferenceList heading="Key squares" items={explanation.keySquares} />
          )}
        </>
      );
    case 'why':
      return <p>{explanation.whyItWorks}</p>;
    case 'defense':
      return (
        <>
          <p>{explanation.defense}</p>
          {explanation.checklist && (
            <ReferenceList heading="Spotting checklist" items={explanation.checklist} />
          )}
        </>
      );
    case 'model-game':
      return modelGame ? (
        <div>
          <h3 className="font-semibold">{modelGame.title}</h3>
          <p className="text-sm text-[var(--muted)]">
            {modelGame.white} – {modelGame.black} · {modelGame.event}
            {modelGame.year !== null ? `, ${modelGame.year}` : ''} · {modelGame.result}
          </p>
          <p className="mt-2 text-sm">{modelGame.summary}</p>
        </div>
      ) : null;
  }
}

function ReferenceList({ heading, items }: { heading: string; items: string[] }) {
  return (
    <div>
      <h3 className="font-semibold">{heading}</h3>
      <ul className="mt-1 list-disc pl-5 text-sm text-[var(--muted)]">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookmarkCheck } from 'lucide-react';
import {
  CHECKMATE_CATEGORIES,
  CHECKMATE_CATEGORY_LABELS,
  checkmateCatalog,
  DEFAULT_CHECKMATE_FILTER,
  markPatternLearned,
  recordPatternDrillCompletion,
  togglePatternBookmark,
  type CheckmateCatalogFilter,
  type CheckmatePattern,
} from '../checkmates';
import { MiniBoard } from '../components/board';
import { SKILL_LEVELS, type CheckmateProgress } from '../domain';
import { createStockfishEngine, type EngineAdapter } from '../engine';
import { getStorageRepository } from '../storage';
import { useAppStore } from '../store/useAppStore';
import {
  CheckmatePatternView,
  CheckmateTags,
  PatternBookmarkButton,
} from './checkmates/CheckmatePatternView';

const CATEGORY_OPTIONS: Array<{ value: CheckmateCatalogFilter['category']; label: string }> = [
  { value: 'all', label: 'All' },
  ...CHECKMATE_CATEGORIES.map((value) => ({ value, label: CHECKMATE_CATEGORY_LABELS[value] })),
];

const SKILL_OPTIONS: Array<{ value: CheckmateCatalogFilter['skillLevel']; label: string }> = [
  { value: 'all', label: 'All' },
  ...SKILL_LEVELS.map((value) => ({ value, label: value })),
];

export interface CheckmatesWorkspaceProps {
  /**
   * Creates the engine for live Drill Mode, on first use; it is disposed on unmount.
   * Defaults to Stockfish WASM. Without an engine a deterministic fallback plays.
   */
  engineFactory?: () => EngineAdapter | null;
}

/** An engine created only once something asks for it, and disposed with its owner. */
function useLazyEngine(factory: () => EngineAdapter | null): () => EngineAdapter | null {
  const createdRef = useRef<{ engine: EngineAdapter | null } | null>(null);
  // Held in a ref so a new factory identity never disposes the engine in use.
  const factoryRef = useRef(factory);
  factoryRef.current = factory;
  useEffect(
    () => () => {
      createdRef.current?.engine?.dispose();
      createdRef.current = null;
    },
    [],
  );
  return useCallback(() => {
    if (!createdRef.current) {
      let engine: EngineAdapter | null = null;
      try {
        engine = factoryRef.current();
      } catch {
        // An engine that cannot start leaves live drills to the fallback.
      }
      createdRef.current = { engine };
    }
    return createdRef.current.engine;
  }, []);
}

export function CheckmatesWorkspace({
  engineFactory = createStockfishEngine,
}: CheckmatesWorkspaceProps = {}) {
  const getEngine = useLazyEngine(engineFactory);
  const [filter, setFilter] = useState<CheckmateCatalogFilter>(DEFAULT_CHECKMATE_FILTER);
  const [progress, setProgress] = useState<Record<string, CheckmateProgress>>({});
  const handoff = useAppStore((s) => s.handoff);
  const clearHandoff = useAppStore((s) => s.clearHandoff);
  const [selectedPatternId, setSelectedPatternId] = useState<string | null>(null);

  useEffect(() => {
    // Handoffs this workspace sends (to Analysis or Bots) are not for it.
    if (!handoff?.patternId || handoff.sourceWorkspace === 'checkmates') return;
    if (handoff.targetWorkspace && handoff.targetWorkspace !== 'checkmates') return;
    if (checkmateCatalog.get(handoff.patternId)) setSelectedPatternId(handoff.patternId);
    clearHandoff();
  }, [handoff, clearHandoff]);

  useEffect(() => {
    let cancelled = false;
    void getStorageRepository()
      .listCheckmateProgress()
      .then(
        (items) => {
          if (!cancelled) {
            // Anything saved while the list was loading is newer than the list.
            setProgress((prev) => ({
              ...Object.fromEntries(items.map((item) => [item.patternId, item])),
              ...prev,
            }));
          }
        },
        () => {
          // Progress unavailable (storage failure): show the catalog without it.
        },
      );
    return () => {
      cancelled = true;
    };
  }, []);

  /** Persist a progress change; a storage failure leaves the on-screen progress unchanged. */
  const persist = useCallback(async (update: Promise<CheckmateProgress>) => {
    try {
      const next = await update;
      setProgress((prev) => ({ ...prev, [next.patternId]: next }));
    } catch {
      // Storage unavailable: training continues without saving this change.
    }
  }, []);

  const handleToggleBookmark = useCallback(
    (patternId: string) => persist(togglePatternBookmark(getStorageRepository(), patternId)),
    [persist],
  );

  const handlePatternLearned = useCallback(
    (patternId: string) => persist(markPatternLearned(getStorageRepository(), patternId)),
    [persist],
  );

  const handleExerciseCompleted = useCallback(
    (patternId: string, exerciseId: string) =>
      persist(recordPatternDrillCompletion(getStorageRepository(), patternId, exerciseId)),
    [persist],
  );

  const bookmarkedIds = useMemo(
    () =>
      new Set(
        Object.values(progress)
          .filter((p) => p.bookmarked)
          .map((p) => p.patternId),
      ),
    [progress],
  );

  const selected = selectedPatternId ? checkmateCatalog.get(selectedPatternId) : undefined;
  if (selected) {
    return (
      <CheckmatePatternView
        key={selected.id}
        pattern={selected}
        progress={progress[selected.id]}
        getEngine={getEngine}
        onBack={() => setSelectedPatternId(null)}
        onToggleBookmark={() => void handleToggleBookmark(selected.id)}
        onPatternLearned={() => void handlePatternLearned(selected.id)}
        onExerciseCompleted={(exerciseId) => void handleExerciseCompleted(selected.id, exerciseId)}
      />
    );
  }

  const visible = checkmateCatalog.filter(filter, bookmarkedIds);

  return (
    <div className="grid gap-5">
      <div className="grid gap-1.5">
        <span className="eyebrow">Checkmate Pattern Training</span>
        <h1 className="text-3xl tracking-tight sm:text-4xl">Checkmate Catalog</h1>
        <p className="text-[var(--muted)]">
          Study recurring mating positions in Learn Mode, then find the finish yourself in Drill
          Mode.
        </p>
      </div>

      <section className="surface-card filter-bar" aria-label="Catalog filters">
        <FilterGroup
          heading="Category"
          label="Filter by category"
          options={CATEGORY_OPTIONS}
          value={filter.category}
          onChange={(category) => setFilter((prev) => ({ ...prev, category }))}
        />
        <FilterGroup
          heading="Skill Level"
          label="Filter by Skill Level"
          options={SKILL_OPTIONS}
          value={filter.skillLevel}
          onChange={(skillLevel) => setFilter((prev) => ({ ...prev, skillLevel }))}
        />
        <button
          type="button"
          className="secondary-btn"
          aria-pressed={filter.bookmarkedOnly}
          onClick={() => setFilter((prev) => ({ ...prev, bookmarkedOnly: !prev.bookmarkedOnly }))}
        >
          <BookmarkCheck size={15} aria-hidden="true" />
          <span>Bookmarked</span>
        </button>
      </section>

      {visible.length === 0 ? (
        <p className="text-[var(--muted)]">No Checkmate Patterns match these filters.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Checkmate Patterns">
          {visible.map((pattern) => (
            <PatternCard
              key={pattern.id}
              pattern={pattern}
              progress={progress[pattern.id]}
              onOpen={() => setSelectedPatternId(pattern.id)}
              onToggleBookmark={() => void handleToggleBookmark(pattern.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function FilterGroup<T extends string>({
  heading,
  label,
  options,
  value,
  onChange,
}: {
  heading: string;
  label: string;
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="filter-field">
      <span className="eyebrow">{heading}</span>
      <div className="segmented segmented-wrap" role="group" aria-label={label}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            className="segmented-btn"
            aria-pressed={value === option.value}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

interface PatternCardProps {
  pattern: CheckmatePattern;
  progress?: CheckmateProgress;
  onOpen: () => void;
  onToggleBookmark: () => void;
}

function PatternCard({ pattern, progress, onOpen, onToggleBookmark }: PatternCardProps) {
  const drilled = pattern.drill.filter(({ id }) =>
    progress?.drilledExerciseIds.includes(id),
  ).length;
  return (
    <article className="surface-card catalog-card" aria-label={pattern.name}>
      <div className="grid gap-3">
        <figure className="course-thumbnail catalog-stage">
          <MiniBoard
            fen={pattern.thumbnail.fen}
            orientation={pattern.side}
            lastMove={pattern.thumbnail.lastMove}
            ariaLabel={`${pattern.name} mating position: ${pattern.thumbnail.caption}`}
          />
          <figcaption>{pattern.thumbnail.caption}</figcaption>
        </figure>
        <div className="flex items-center justify-between gap-2">
          <CheckmateTags pattern={pattern} progress={progress} />
          <PatternBookmarkButton
            patternName={pattern.name}
            bookmarked={progress?.bookmarked ?? false}
            onToggle={onToggleBookmark}
          />
        </div>
        <h2 className="text-xl">{pattern.name}</h2>
        <p className="text-sm text-[var(--muted)]">{pattern.tagline}</p>
      </div>
      <div className="catalog-footer">
        <div className="catalog-progress">
          <div className="progress-track" aria-hidden="true">
            <div style={{ width: `${(100 * drilled) / Math.max(1, pattern.drill.length)}%` }} />
          </div>
          <p>
            {progress?.learned ? 'Learned' : 'Not learned yet'} · {drilled} / {pattern.drill.length}{' '}
            exercises drilled
          </p>
        </div>
        <button type="button" className="secondary-btn" onClick={onOpen}>
          Open Checkmate Pattern →
        </button>
      </div>
    </article>
  );
}

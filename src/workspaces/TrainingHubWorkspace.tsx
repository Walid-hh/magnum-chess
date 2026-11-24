import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  DEFAULT_PUZZLE_STATS,
  STARTING_FEN,
  type GameReviewRecord,
  type OpeningProgress,
  type PuzzleStats,
} from '../domain';
import { getStorageRepository } from '../storage';
import { useAppStore } from '../store/useAppStore';

interface HubSummary {
  reviews: GameReviewRecord[];
  openingProgress: OpeningProgress[];
  puzzleStats: PuzzleStats;
}

export function TrainingHubWorkspace() {
  const setWorkspace = useAppStore((s) => s.setWorkspace);
  const setHandoff = useAppStore((s) => s.setHandoff);
  const [summary, setSummary] = useState<HubSummary>({
    reviews: [],
    openingProgress: [],
    puzzleStats: DEFAULT_PUZZLE_STATS,
  });

  useEffect(() => {
    let active = true;
    const storage = getStorageRepository();
    void Promise.all([
      storage.listGameReviews(),
      storage.listOpeningProgress(),
      storage.getPuzzleStats(),
    ]).then(([reviews, openingProgress, puzzleStats]) => {
      if (active) {
        setSummary({ reviews, openingProgress, puzzleStats });
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const drilledCourses = summary.openingProgress.filter((p) => p.drilledLineIds.length > 0).length;
  const totalSolvedPuzzles = summary.puzzleStats.solvedClean + summary.puzzleStats.solvedAssisted;

  return (
    <div className="grid gap-6">
      <div className="grid gap-2">
        <span className="eyebrow">Magnum-Chess</span>
        <h1 className="text-4xl tracking-tight sm:text-5xl">Training Hub</h1>
        <p className="text-[var(--muted)]">
          Local-first chess training. Your Game Reviews, Opening Courses, and Puzzle stats stay on
          this device.
        </p>
      </div>

      <section className="surface-card grid gap-4 sm:grid-cols-[1.2fr_auto] sm:items-center">
        <div className="grid gap-2">
          <span className="eyebrow">Analysis &amp; Interactive Board</span>
          <h2 className="text-2xl sm:text-3xl">Explore positions with full board ergonomics</h2>
          <p className="text-[var(--muted)]">
            Drag-and-drop or click to move, draw right-click arrows, promote to any piece, and step
            through moves with keyboard arrows.
          </p>
        </div>
        <button
          type="button"
          className="primary-btn self-start sm:self-center"
          onClick={() => setWorkspace('analysis')}
        >
          <span>Open Analysis</span>
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      </section>

      <div className="grid gap-4 md:grid-cols-3">
        <section className="surface-card grid content-between gap-3">
          <div className="grid gap-1.5">
            <span className="eyebrow">Opening Courses</span>
            <div className="font-serif text-3xl text-[var(--gold)]">{drilledCourses}</div>
            <p className="text-sm text-[var(--muted)]">
              Courses practiced in Drill Mode across the Opening Catalog.
            </p>
          </div>
          <button
            type="button"
            className="quiet-btn justify-self-start"
            onClick={() => setWorkspace('openings')}
          >
            <span>Opening Catalog</span>
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        </section>

        <section className="surface-card grid content-between gap-3">
          <div className="grid gap-1.5">
            <span className="eyebrow">Puzzles</span>
            <div className="font-serif text-3xl text-[var(--gold)]">{totalSolvedPuzzles}</div>
            <p className="text-sm text-[var(--muted)]">
              {summary.puzzleStats.solvedClean} clean · {summary.puzzleStats.solvedAssisted}{' '}
              assisted · best streak {summary.puzzleStats.bestStreak}
            </p>
          </div>
          <button
            type="button"
            className="quiet-btn justify-self-start"
            onClick={() => setWorkspace('puzzles')}
          >
            <span>Open Puzzles</span>
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        </section>

        <section className="surface-card grid content-between gap-3">
          <div className="grid gap-1.5">
            <span className="eyebrow">Recent Game Reviews</span>
            <div className="font-serif text-3xl text-[var(--gold)]">{summary.reviews.length}</div>
            <p className="text-sm text-[var(--muted)]">
              {summary.reviews[0]
                ? `Latest: ${summary.reviews[0].title}`
                : 'No saved Game Reviews yet.'}
            </p>
          </div>
          <button
            type="button"
            className="quiet-btn justify-self-start"
            onClick={() => {
              const latest = summary.reviews[0];
              if (latest) {
                setHandoff({
                  fen: STARTING_FEN,
                  sourceWorkspace: 'training-hub',
                  reviewId: latest.id,
                });
              }
              setWorkspace('analysis');
            }}
          >
            <span>{summary.reviews[0] ? 'Open latest Game Review' : 'Open Analysis'}</span>
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        </section>
      </div>

      <section className="surface-card flex flex-wrap items-center justify-between gap-4">
        <div className="grid gap-1">
          <h3 className="text-xl">Bot Sparring</h3>
          <p className="text-sm text-[var(--muted)]">
            Play full games or spar from any analyzed or opening position at your Skill Level.
          </p>
        </div>
        <button type="button" className="primary-btn" onClick={() => setWorkspace('bots')}>
          <span>Pick a Bot</span>
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      </section>
    </div>
  );
}

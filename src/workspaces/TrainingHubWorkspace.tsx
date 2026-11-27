import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { ArrowRight, Bookmark, Play, RotateCcw } from 'lucide-react';
import { STARTING_FEN, type CrossModeHandoff, type WorkspaceId } from '../domain';
import {
  loadTrainingHubProgress,
  type CourseProgressSummary,
  type OpeningCoursesSummary,
  type PuzzlesSummary,
  type RecentGameReviewSummary,
  type TrainingHubProgress,
} from '../hub';
import type { CheckmatePatternsSummary } from '../hub/progressSummary';
import type { BotProfile } from '../bots';
import { getStorageRepository } from '../storage';
import { useAppStore } from '../store/useAppStore';

type Launch = (
  workspace: WorkspaceId,
  handoff?: Omit<CrossModeHandoff, 'fen' | 'sourceWorkspace'>,
) => void;

function plural(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`;
}

function formatAccuracy(value: number | undefined): string {
  return value === undefined ? '—' : `${value.toFixed(1)}%`;
}

export function TrainingHubWorkspace() {
  const setWorkspace = useAppStore((s) => s.setWorkspace);
  const navigateWithHandoff = useAppStore((s) => s.navigateWithHandoff);
  const [progress, setProgress] = useState<TrainingHubProgress | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);

  // Reload whenever the Training Hub mounts (i.e. becomes the active workspace) or the tab regains
  // focus, so progress made in other workspaces shows up immediately.
  useEffect(() => {
    let active = true;
    const refresh = () => {
      loadTrainingHubProgress(getStorageRepository()).then(
        (next) => {
          if (active) setProgress(next);
        },
        () => {
          if (active) setLoadFailed(true);
        },
      );
    };
    refresh();
    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  const launch = useCallback<Launch>(
    (workspace, handoff) => {
      if (handoff) {
        navigateWithHandoff(workspace, {
          fen: STARTING_FEN,
          sourceWorkspace: 'training-hub',
          ...handoff,
        });
      } else {
        setWorkspace(workspace);
      }
    },
    [navigateWithHandoff, setWorkspace],
  );

  return (
    <div className="grid gap-6">
      <div className="grid gap-2">
        <span className="eyebrow">Magnum-Chess</span>
        <h1 className="text-4xl tracking-tight sm:text-5xl">Training Hub</h1>
        <p className="text-[var(--muted)]">
          Local-first chess training. Your Game Reviews, Opening Courses, Checkmate Patterns, and
          Puzzle stats stay on this device.
        </p>
      </div>

      <section className="surface-card grid gap-4 sm:grid-cols-[1.2fr_auto] sm:items-center">
        <div className="grid gap-2">
          <span className="eyebrow">Analysis &amp; Interactive Board</span>
          <h2 className="text-2xl sm:text-3xl">Explore positions with full board ergonomics</h2>
          <p className="text-[var(--muted)]">
            Load a PGN or FEN, import a public Chess.com or Lichess game, and run a Stockfish Game
            Review.
          </p>
        </div>
        <button
          type="button"
          className="primary-btn self-start sm:self-center"
          onClick={() => launch('analysis')}
        >
          <span>Open Analysis</span>
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      </section>

      {progress ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <OpeningCoursesCard summary={progress.openings} launch={launch} />
          <CheckmatePatternsCard summary={progress.checkmates} launch={launch} />
          <PuzzlesCard summary={progress.puzzles} launch={launch} />
          <RecentReviewsCard reviews={progress.recentReviews} launch={launch} />
          <BotsCard bots={progress.bots} launch={launch} />
        </div>
      ) : (
        <p className="text-sm text-[var(--muted)]" role="status">
          {loadFailed
            ? 'Your local progress could not be loaded. Training still works; progress may not be saved.'
            : 'Loading your local progress…'}
        </p>
      )}
    </div>
  );
}

function HubCard({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="surface-card grid content-start gap-3" aria-label={label}>
      <span className="eyebrow">{label}</span>
      {children}
    </section>
  );
}

function Metric({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="grid gap-0.5">
      <dt className="text-xs text-[var(--muted)]">{label}</dt>
      <dd className="m-0 font-serif text-2xl text-[var(--gold)]">{value}</dd>
    </div>
  );
}

function OpeningCoursesCard({
  summary,
  launch,
}: {
  summary: OpeningCoursesSummary;
  launch: Launch;
}) {
  const openCourse = (course: CourseProgressSummary) =>
    launch('openings', { courseId: course.courseId });
  const started = summary.learnedLines > 0 || summary.drilledLines > 0;

  return (
    <HubCard label="Opening Courses">
      {started ? (
        <dl className="grid grid-cols-3 gap-3">
          <Metric label="Lines learned" value={`${summary.learnedLines} / ${summary.totalLines}`} />
          <Metric label="Lines drilled" value={`${summary.drilledLines} / ${summary.totalLines}`} />
          <Metric label="Bookmarked" value={summary.bookmarked.length} />
        </dl>
      ) : (
        <p className="text-sm text-[var(--muted)]">
          {summary.totalCourses} Opening Courses and {summary.totalLines} Lines are waiting. Study a
          Line in Learn Mode, then play it from memory in Drill Mode — your progress shows up here.
        </p>
      )}

      {summary.inProgress.length > 0 && (
        <ul className="grid gap-2" aria-label="In-progress Opening Courses">
          {summary.inProgress.slice(0, 3).map((course) => (
            <li key={course.courseId}>
              <button
                type="button"
                className="quiet-btn w-full justify-between"
                aria-label={`Resume ${course.name}`}
                onClick={() => openCourse(course)}
              >
                <span className="font-semibold">{course.name}</span>
                <span className="text-xs text-[var(--muted)]">
                  {course.learnedLines}/{course.totalLines} learned · {course.drilledLines}/
                  {course.totalLines} drilled
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {summary.bookmarked.length > 0 && (
        <div className="grid gap-1.5">
          <span className="text-xs text-[var(--muted)]">Bookmarked</span>
          <ul className="flex flex-wrap gap-1.5" aria-label="Bookmarked Opening Courses">
            {summary.bookmarked.map((course) => (
              <li key={course.courseId}>
                <button
                  type="button"
                  className="quiet-btn"
                  aria-label={`Open ${course.name}`}
                  onClick={() => openCourse(course)}
                >
                  <Bookmark size={13} aria-hidden="true" />
                  <span>{course.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <button
        type="button"
        className="quiet-btn justify-self-start"
        onClick={() => launch('openings')}
      >
        <span>Browse Opening Catalog</span>
        <ArrowRight size={15} aria-hidden="true" />
      </button>
    </HubCard>
  );
}

/** The explicit `{' '}`s keep each figure a separate phrase when the card is read as plain text. */
function CheckmatePatternsCard({
  summary,
  launch,
}: {
  summary: CheckmatePatternsSummary;
  launch: Launch;
}) {
  const started = summary.learnedPatterns > 0 || summary.completedDrills > 0;
  const metrics = [
    { value: `${summary.learnedPatterns} / ${summary.totalPatterns}`, label: 'patterns learned' },
    { value: `${summary.completedDrills} / ${summary.totalDrills}`, label: 'drills completed' },
  ];

  return (
    <HubCard label="Checkmate Patterns">
      {' '}
      {started ? (
        <ul className="grid grid-cols-2 gap-3" aria-label="Checkmate Pattern progress">
          {metrics.map((metric) => (
            <li
              key={metric.label}
              className="grid content-start gap-0.5 rounded-lg border border-[var(--line)] bg-[var(--raised)] p-3"
            >
              <span className="font-serif text-2xl text-[var(--gold)]">{metric.value}</span>{' '}
              <span className="text-xs text-[var(--muted)]">{metric.label}</span>{' '}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-[var(--muted)]">
          {summary.totalPatterns} Checkmate Patterns are waiting. Study one in Learn Mode, then find
          the finish in Drill Mode — your progress shows up here.
        </p>
      )}
      {summary.bookmarked.length > 0 && (
        <div className="grid gap-1.5">
          <span className="text-xs text-[var(--muted)]">Bookmarked</span>
          <ul className="flex flex-wrap gap-1.5" aria-label="Bookmarked Checkmate Patterns">
            {summary.bookmarked.map((pattern) => (
              <li key={pattern.patternId}>
                <button
                  type="button"
                  className="quiet-btn"
                  aria-label={`Open ${pattern.name}`}
                  onClick={() => launch('checkmates', { patternId: pattern.patternId })}
                >
                  <Bookmark size={13} aria-hidden="true" />
                  <span>{pattern.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <button
        type="button"
        className="quiet-btn justify-self-start"
        onClick={() => launch('checkmates')}
      >
        <span>Browse Checkmate Catalog</span>
        <ArrowRight size={15} aria-hidden="true" />
      </button>
    </HubCard>
  );
}

function PuzzlesCard({ summary, launch }: { summary: PuzzlesSummary; launch: Launch }) {
  return (
    <HubCard label="Puzzles">
      {summary.attempted > 0 ? (
        <dl className="grid grid-cols-3 gap-3">
          <Metric label="Solved" value={summary.totalSolved} />
          <Metric label="Clean" value={summary.solvedClean} />
          <Metric label="Assisted" value={summary.solvedAssisted} />
          <Metric
            label="Accuracy"
            value={summary.accuracy === null ? '—' : `${Math.round(summary.accuracy * 100)}%`}
          />
          <Metric label="Streak" value={summary.currentStreak} />
          <Metric label="Best streak" value={summary.bestStreak} />
        </dl>
      ) : (
        <p className="text-sm text-[var(--muted)]">
          No Puzzles attempted yet. Pick a set below — the Hint Ladder is there if you get stuck.
        </p>
      )}
      <ul className="flex flex-wrap gap-1.5" aria-label="Puzzle quick launch">
        {summary.quickLaunches.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              className="quiet-btn"
              aria-label={`Solve ${item.label} Puzzles`}
              onClick={() =>
                launch('puzzles', {
                  puzzlePack: item.pack,
                  ...(item.theme !== 'all' ? { puzzleTheme: item.theme } : {}),
                })
              }
            >
              <span>{item.label}</span>
              <span className="text-xs text-[var(--muted)]">{item.count}</span>
            </button>
          </li>
        ))}
      </ul>
    </HubCard>
  );
}

function mistakeSummary(review: RecentGameReviewSummary): string {
  const parts = [
    review.blunders && plural(review.blunders, 'Blunder'),
    review.mistakes && plural(review.mistakes, 'Mistake'),
    review.misses && plural(review.misses, 'Miss', 'Misses'),
    review.inaccuracies && plural(review.inaccuracies, 'Inaccuracy', 'Inaccuracies'),
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(' · ') : 'No Inaccuracies, Mistakes or Blunders';
}

function RecentReviewsCard({
  reviews,
  launch,
}: {
  reviews: RecentGameReviewSummary[];
  launch: Launch;
}) {
  return (
    <HubCard label="Recent Game Reviews">
      {reviews.length === 0 ? (
        <>
          <p className="text-sm text-[var(--muted)]">
            No Game Reviews yet. Load a PGN or import a Chess.com / Lichess game in Analysis, run a
            Game Review, and retrain your mistakes with a Retry Drill.
          </p>
          <button
            type="button"
            className="quiet-btn justify-self-start"
            onClick={() => launch('analysis')}
          >
            <span>Review a game</span>
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        </>
      ) : (
        <ul className="grid gap-2" aria-label="Recent Game Reviews">
          {reviews.map((review) => (
            <li
              key={review.id}
              className="grid gap-2 rounded-lg border border-[var(--line)] p-3"
              aria-label={review.title}
            >
              <button
                type="button"
                className="grid gap-0.5 text-left"
                aria-label={`Open Game Review ${review.title}`}
                onClick={() => launch('analysis', { reviewId: review.id })}
              >
                <span className="font-semibold">{review.title}</span>
                {review.opening && (
                  <span className="text-xs text-[var(--muted)]">{review.opening}</span>
                )}
                <span className="text-xs text-[var(--muted)]">
                  White {formatAccuracy(review.whiteAccuracy)} · Black{' '}
                  {formatAccuracy(review.blackAccuracy)}
                </span>
                <span className="text-xs text-[var(--muted)]">{mistakeSummary(review)}</span>
              </button>
              {review.retrySide ? (
                <button
                  type="button"
                  className="primary-btn justify-self-start"
                  onClick={() =>
                    launch('analysis', {
                      reviewId: review.id,
                      startRetryDrill: review.retrySide ?? 'both',
                    })
                  }
                >
                  <RotateCcw size={14} aria-hidden="true" />
                  <span>Retry Drill · {review.retryRemaining} left</span>
                </button>
              ) : (
                <span className="status-pill justify-self-start">
                  No Retry Drill positions left
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </HubCard>
  );
}

function BotsCard({ bots, launch }: { bots: BotProfile[]; launch: Launch }) {
  return (
    <HubCard label="Quick-Launch Bots">
      <p className="text-sm text-[var(--muted)]">
        Spar a full game against a Bot at your Skill Level.
      </p>
      <ul className="grid gap-2" aria-label="Quick-launch Bots">
        {bots.map((bot) => (
          <li key={bot.id}>
            <button
              type="button"
              className="quiet-btn w-full justify-between"
              aria-label={`Play ${bot.name}`}
              onClick={() => launch('bots', { botId: bot.id })}
            >
              <span className="flex items-center gap-2">
                <Play size={14} aria-hidden="true" />
                <span className="font-semibold">{bot.name}</span>
              </span>
              <span className="text-xs text-[var(--muted)]">
                {bot.skillLevel} · ~{bot.rating}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <button type="button" className="quiet-btn justify-self-start" onClick={() => launch('bots')}>
        <span>All Bots</span>
        <ArrowRight size={15} aria-hidden="true" />
      </button>
    </HubCard>
  );
}

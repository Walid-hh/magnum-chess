import { useCallback, useEffect, useState, type ReactNode } from 'react';
import {
  ArrowRight,
  BookOpen,
  Bookmark,
  Bot,
  Crown,
  History,
  Play,
  Puzzle,
  RotateCcw,
  type LucideIcon,
} from 'lucide-react';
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
import { TrainingHubArtwork } from '../components/hub/TrainingHubArtwork';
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

  const nextCourse = progress?.openings.inProgress[0];

  return (
    <div className="hub">
      <header className="hub-hero">
        <TrainingHubArtwork />
        <div className="hub-hero-copy">
          <h1 className="hub-title">Training Hub</h1>
          <p className="hub-lede">
            Study an Opening Course, solve Puzzles, or run a Game Review. Your progress stays on
            this device.
          </p>
          <div className="hub-actions">
            <button type="button" className="primary-btn" onClick={() => launch('analysis')}>
              <span>Open Analysis</span>
              <ArrowRight size={16} aria-hidden="true" />
            </button>
            {nextCourse && (
              <button
                type="button"
                className="secondary-btn"
                onClick={() => launch('openings', { courseId: nextCourse.courseId })}
              >
                <Play size={15} aria-hidden="true" />
                <span>Continue {nextCourse.name}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {progress ? (
        <div className="hub-grid">
          <OpeningCoursesCard summary={progress.openings} launch={launch} />
          <CheckmatePatternsCard summary={progress.checkmates} launch={launch} />
          <PuzzlesCard summary={progress.puzzles} launch={launch} />
          <RecentReviewsCard reviews={progress.recentReviews} launch={launch} />
          <BotsCard bots={progress.bots} launch={launch} />
        </div>
      ) : (
        <p className="hub-note" role="status">
          {loadFailed
            ? 'Your local progress could not be loaded. Training still works; progress may not be saved.'
            : 'Loading your local progress…'}
        </p>
      )}
    </div>
  );
}

function HubCard({
  label,
  icon: Icon,
  wide = false,
  children,
}: {
  label: string;
  icon: LucideIcon;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <section className={wide ? 'hub-card hub-card-wide' : 'hub-card'} aria-label={label}>
      <div className="hub-card-head">
        <span className="hub-tile" aria-hidden="true">
          <Icon size={17} />
        </span>
        <h2>{label}</h2>
      </div>
      {children}
    </section>
  );
}

function Metric({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="hub-metric">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

/** Decorative: the figures it draws are always written out next to it. */
function ProgressBar({ done, total }: { done: number; total: number }) {
  const percent = total > 0 ? Math.min(100, (done / total) * 100) : 0;
  return (
    <span className="hub-meter" aria-hidden="true">
      <span style={{ width: `${percent}%` }} />
    </span>
  );
}

function BrowseButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" className="ghost-btn hub-browse" onClick={onClick}>
      <span>{label}</span>
      <ArrowRight size={15} aria-hidden="true" />
    </button>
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
    <HubCard label="Opening Courses" icon={BookOpen}>
      {started ? (
        <dl className="hub-metrics">
          <Metric label="Lines learned" value={`${summary.learnedLines} / ${summary.totalLines}`} />
          <Metric label="Lines drilled" value={`${summary.drilledLines} / ${summary.totalLines}`} />
          <Metric label="Bookmarked" value={summary.bookmarked.length} />
        </dl>
      ) : (
        <p className="hub-note">
          {summary.totalCourses} Opening Courses and {summary.totalLines} Lines are waiting. Study a
          Line in Learn Mode, then play it from memory in Drill Mode — your progress shows up here.
        </p>
      )}

      {summary.inProgress.length > 0 && (
        <ul className="hub-list" aria-label="In-progress Opening Courses">
          {summary.inProgress.slice(0, 3).map((course) => (
            <li key={course.courseId}>
              <button
                type="button"
                className="secondary-btn hub-course"
                aria-label={`Resume ${course.name}`}
                onClick={() => openCourse(course)}
              >
                <span className="hub-name">{course.name}</span>
                <span className="hub-detail">
                  {course.learnedLines}/{course.totalLines} learned · {course.drilledLines}/
                  {course.totalLines} drilled
                </span>
                <ProgressBar done={course.drilledLines} total={course.totalLines} />
              </button>
            </li>
          ))}
        </ul>
      )}

      {summary.bookmarked.length > 0 && (
        <div className="hub-group">
          <span className="eyebrow">Bookmarked</span>
          <ul className="hub-chips" aria-label="Bookmarked Opening Courses">
            {summary.bookmarked.map((course) => (
              <li key={course.courseId}>
                <button
                  type="button"
                  className="secondary-btn hub-chip"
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

      <BrowseButton label="Browse Opening Catalog" onClick={() => launch('openings')} />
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
    { done: summary.learnedPatterns, total: summary.totalPatterns, label: 'patterns learned' },
    { done: summary.completedDrills, total: summary.totalDrills, label: 'drills completed' },
  ];

  return (
    <HubCard label="Checkmate Patterns" icon={Crown}>
      {' '}
      {started ? (
        <ul className="hub-metrics hub-metrics-pair" aria-label="Checkmate Pattern progress">
          {metrics.map((metric) => (
            <li key={metric.label} className="hub-metric">
              <span className="hub-figure">
                {metric.done} / {metric.total}
              </span>{' '}
              <span className="hub-detail">{metric.label}</span>{' '}
              <ProgressBar done={metric.done} total={metric.total} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="hub-note">
          {summary.totalPatterns} Checkmate Patterns are waiting. Study one in Learn Mode, then find
          the finish in Drill Mode — your progress shows up here.
        </p>
      )}
      {summary.bookmarked.length > 0 && (
        <div className="hub-group">
          <span className="eyebrow">Bookmarked</span>
          <ul className="hub-chips" aria-label="Bookmarked Checkmate Patterns">
            {summary.bookmarked.map((pattern) => (
              <li key={pattern.patternId}>
                <button
                  type="button"
                  className="secondary-btn hub-chip"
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
      <BrowseButton label="Browse Checkmate Catalog" onClick={() => launch('checkmates')} />
    </HubCard>
  );
}

function PuzzlesCard({ summary, launch }: { summary: PuzzlesSummary; launch: Launch }) {
  return (
    <HubCard label="Puzzles" icon={Puzzle}>
      {summary.attempted > 0 ? (
        <dl className="hub-metrics">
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
        <p className="hub-note">
          No Puzzles attempted yet. Pick a set below — the Hint Ladder is there if you get stuck.
        </p>
      )}
      <ul className="hub-chips" aria-label="Puzzle quick launch">
        {summary.quickLaunches.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              className="secondary-btn hub-chip"
              aria-label={`Solve ${item.label} Puzzles`}
              onClick={() =>
                launch('puzzles', {
                  puzzlePack: item.pack,
                  ...(item.theme !== 'all' ? { puzzleTheme: item.theme } : {}),
                })
              }
            >
              <span>{item.label}</span>
              <span className="hub-count">{item.count}</span>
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
  return parts.length > 0 ? parts.join(' · ') : 'No Inaccuracies, Mistakes, Misses or Blunders';
}

function RecentReviewsCard({
  reviews,
  launch,
}: {
  reviews: RecentGameReviewSummary[];
  launch: Launch;
}) {
  return (
    <HubCard label="Recent Game Reviews" icon={History} wide>
      {reviews.length === 0 ? (
        <>
          <p className="hub-note">
            No Game Reviews yet. Load a PGN or import a Chess.com / Lichess game in Analysis, run a
            Game Review, and retrain your mistakes with a Retry Drill.
          </p>
          <BrowseButton label="Review a game" onClick={() => launch('analysis')} />
        </>
      ) : (
        <ul className="hub-reviews" aria-label="Recent Game Reviews">
          {reviews.map((review) => (
            <li key={review.id} className="hub-review" aria-label={review.title}>
              <button
                type="button"
                className="hub-review-open"
                aria-label={`Open Game Review ${review.title}`}
                onClick={() => launch('analysis', { reviewId: review.id })}
              >
                <span className="hub-name">{review.title}</span>
                {review.opening && <span className="hub-detail">{review.opening}</span>}
                <span className="hub-detail">
                  White {formatAccuracy(review.whiteAccuracy)} · Black{' '}
                  {formatAccuracy(review.blackAccuracy)}
                </span>
                <span className="hub-detail">{mistakeSummary(review)}</span>
              </button>
              {review.retrySide ? (
                <button
                  type="button"
                  className="secondary-btn"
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
                <span className="status-pill">No Retry Drill positions left</span>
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
    <HubCard label="Quick-Launch Bots" icon={Bot} wide>
      <p className="hub-note">Spar a full game against a Bot at your Skill Level.</p>
      <ul className="hub-bots" aria-label="Quick-launch Bots">
        {bots.map((bot) => (
          <li key={bot.id}>
            <button
              type="button"
              className="secondary-btn hub-bot"
              aria-label={`Play ${bot.name}`}
              onClick={() => launch('bots', { botId: bot.id })}
            >
              <Bot size={20} aria-hidden="true" />
              <span className="hub-name">{bot.name}</span>
              <span className="hub-detail">
                {bot.skillLevel} · ~{bot.rating}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <BrowseButton label="All Bots" onClick={() => launch('bots')} />
    </HubCard>
  );
}

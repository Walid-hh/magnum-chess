import { useCallback, useEffect, useMemo, useState } from 'react';
import { BookmarkCheck } from 'lucide-react';
import { MiniBoard } from '../components/board';
import { SKILL_LEVELS, type OpeningProgress, type Side, type SkillLevel } from '../domain';
import {
  DEFAULT_CATALOG_FILTER,
  markLineLearned,
  openingCatalog,
  recordDrillCompletion,
  recordQuizMastery,
  toggleCourseBookmark,
  type DrillSession,
  type OpeningCatalogFilter,
  type OpeningCourse,
} from '../openings';
import { getStorageRepository } from '../storage';
import { useAppStore } from '../store/useAppStore';
import { BookmarkButton, CourseTags } from './openings/CourseBadges';
import { OpeningCourseView } from './openings/OpeningCourseView';

const SIDE_OPTIONS: Array<{ value: Side | 'all'; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'white', label: 'White' },
  { value: 'black', label: 'Black' },
];

const SKILL_OPTIONS: Array<{ value: SkillLevel | 'all'; label: string }> = [
  { value: 'all', label: 'All' },
  ...SKILL_LEVELS.map((level) => ({ value: level, label: level })),
];

export function OpeningsWorkspace() {
  const [filter, setFilter] = useState<OpeningCatalogFilter>(DEFAULT_CATALOG_FILTER);
  const [progress, setProgress] = useState<Record<string, OpeningProgress>>({});
  const [quizSaveFailures, setQuizSaveFailures] = useState<ReadonlySet<string>>(new Set());
  const handoff = useAppStore((s) => s.handoff);
  const clearHandoff = useAppStore((s) => s.clearHandoff);
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);

  useEffect(() => {
    // Handoffs this workspace sends (to Analysis or Bots) are not for it.
    if (!handoff?.courseId || handoff.sourceWorkspace === 'openings') return;
    if (handoff.targetWorkspace && handoff.targetWorkspace !== 'openings') return;
    if (openingCatalog.get(handoff.courseId)) setSelectedCourseId(handoff.courseId);
    clearHandoff();
  }, [handoff, clearHandoff]);

  useEffect(() => {
    let cancelled = false;
    void getStorageRepository()
      .listOpeningProgress()
      .then(
        (items) => {
          if (!cancelled) {
            setProgress(Object.fromEntries(items.map((item) => [item.courseId, item])));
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

  const storeProgress = useCallback((next: OpeningProgress | null) => {
    if (next) setProgress((prev) => ({ ...prev, [next.courseId]: next }));
  }, []);

  /** Persist a progress change; a storage failure leaves the on-screen progress unchanged. */
  const persist = useCallback(
    async (update: Promise<OpeningProgress | null>) => {
      try {
        storeProgress(await update);
      } catch {
        // Storage unavailable: training continues without saving this change.
      }
    },
    [storeProgress],
  );

  const handleToggleBookmark = useCallback(
    (courseId: string) => persist(toggleCourseBookmark(getStorageRepository(), courseId)),
    [persist],
  );

  const handleLineLearned = useCallback(
    (courseId: string, lineId: string) =>
      persist(markLineLearned(getStorageRepository(), courseId, lineId)),
    [persist],
  );

  const handleDrillCompleted = useCallback(
    (session: DrillSession) => persist(recordDrillCompletion(getStorageRepository(), session)),
    [persist],
  );

  const handleQuizMastered = useCallback(
    async (courseId: string, questionIds: string[]) => {
      try {
        storeProgress(await recordQuizMastery(getStorageRepository(), courseId, questionIds));
      } catch {
        setQuizSaveFailures((previous) => new Set(previous).add(courseId));
      }
    },
    [storeProgress],
  );

  const bookmarkedIds = useMemo(
    () =>
      new Set(
        Object.values(progress)
          .filter((p) => p.bookmarked)
          .map((p) => p.courseId),
      ),
    [progress],
  );

  const selectedCourse = selectedCourseId ? openingCatalog.get(selectedCourseId) : undefined;
  if (selectedCourse) {
    return (
      <OpeningCourseView
        key={selectedCourse.id}
        course={selectedCourse}
        progress={progress[selectedCourse.id]}
        quizSaveFailed={quizSaveFailures.has(selectedCourse.id)}
        onBack={() => setSelectedCourseId(null)}
        onToggleBookmark={() => void handleToggleBookmark(selectedCourse.id)}
        onLineLearned={(lineId) => void handleLineLearned(selectedCourse.id, lineId)}
        onDrillCompleted={(session) => void handleDrillCompleted(session)}
        onQuizMastered={(ids) => void handleQuizMastered(selectedCourse.id, ids)}
      />
    );
  }

  const visible = openingCatalog.filter(filter, bookmarkedIds);

  return (
    <div className="grid gap-5">
      <div className="grid gap-1.5">
        <span className="eyebrow">Opening Training</span>
        <h1 className="text-3xl tracking-tight sm:text-4xl">Opening Catalog</h1>
        <p className="text-[var(--muted)]">
          Choose an Opening Course by side and Skill Level, study its Plan, Lines and Model Game in
          Learn Mode, then play its Lines from memory in Drill Mode.
        </p>
      </div>

      <section className="surface-card filter-bar" aria-label="Catalog filters">
        <div className="filter-field">
          <span className="eyebrow">Side</span>
          <div className="segmented" role="group" aria-label="Filter by side">
            {SIDE_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                className="segmented-btn"
                aria-pressed={filter.side === option.value}
                onClick={() => setFilter((prev) => ({ ...prev, side: option.value }))}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <div className="filter-field">
          <span className="eyebrow">Skill Level</span>
          <div className="segmented segmented-wrap" role="group" aria-label="Filter by Skill Level">
            {SKILL_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                className="segmented-btn"
                aria-pressed={filter.skillLevel === option.value}
                onClick={() => setFilter((prev) => ({ ...prev, skillLevel: option.value }))}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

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
        <p className="text-[var(--muted)]">No Opening Courses match these filters.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Opening Courses">
          {visible.map((course) => (
            <CourseCard
              key={course.id}
              course={course}
              progress={progress[course.id]}
              onOpen={() => setSelectedCourseId(course.id)}
              onToggleBookmark={() => void handleToggleBookmark(course.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

interface CourseCardProps {
  course: OpeningCourse;
  progress?: OpeningProgress;
  onOpen: () => void;
  onToggleBookmark: () => void;
}

function CourseCard({ course, progress, onOpen, onToggleBookmark }: CourseCardProps) {
  const bookmarked = progress?.bookmarked ?? false;
  const learned = course.lines.filter((line) =>
    progress?.completedLineIds.includes(line.id),
  ).length;
  const drilled = course.lines.filter((line) => progress?.drilledLineIds.includes(line.id)).length;
  const quizTotal = course.quiz?.length ?? 0;
  const quizIds = new Set(course.quiz?.map((question) => question.id));
  const mastered = (progress?.masteredQuizQuestionIds ?? []).filter((id) => quizIds.has(id)).length;
  return (
    <article className="surface-card catalog-card" aria-label={course.name}>
      <div className="grid gap-3">
        {course.thumbnail && (
          <figure className="course-thumbnail catalog-stage">
            <MiniBoard
              fen={course.thumbnail.fen}
              orientation={course.side}
              lastMove={course.thumbnail.lastMove}
              ariaLabel={`${course.name} defining position: ${course.thumbnail.caption}`}
            />
            <figcaption>{course.thumbnail.caption}</figcaption>
          </figure>
        )}
        <div className="flex items-center justify-between gap-2">
          <CourseTags course={course} />
          <BookmarkButton
            courseName={course.name}
            bookmarked={bookmarked}
            onToggle={onToggleBookmark}
          />
        </div>
        <h2 className="text-xl">{course.name}</h2>
        <p className="text-sm text-[var(--muted)]">{course.tagline}</p>
      </div>
      <div className="catalog-footer">
        <div className="catalog-progress">
          <div className="progress-track" aria-hidden="true">
            <div style={{ width: `${(100 * learned) / Math.max(1, course.lines.length)}%` }} />
          </div>
          <p>
            {learned} / {course.lines.length} Lines learned · {drilled} / {course.lines.length}{' '}
            drilled · Model Game: {course.modelGame.title}
          </p>
          {quizTotal > 0 && mastered > 0 && (
            <span className="move-badge justify-self-start">
              Quiz: {mastered} / {quizTotal}
            </span>
          )}
        </div>
        <button type="button" className="secondary-btn" onClick={onOpen}>
          Open Opening Course →
        </button>
      </div>
    </article>
  );
}

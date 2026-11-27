import type { OpeningProgress } from '../domain';
import type { StorageRepository } from '../storage';
import { emptyOpeningProgress } from '../storage/normalize';

export { emptyOpeningProgress };

/** Flips the bookmark on an Opening Course, keeping any Line progress already stored. */
export function toggleCourseBookmark(
  storage: StorageRepository,
  courseId: string,
): Promise<OpeningProgress> {
  return storage.updateOpeningProgress(courseId, (current) => ({
    ...current,
    bookmarked: !current.bookmarked,
  }));
}

/** Records a Line as learned in Learn Mode. Idempotent. */
export function markLineLearned(
  storage: StorageRepository,
  courseId: string,
  lineId: string,
): Promise<OpeningProgress> {
  return storage.updateOpeningProgress(courseId, (current) =>
    current.completedLineIds.includes(lineId)
      ? current
      : {
          ...current,
          completedLineIds: [...current.completedLineIds, lineId],
          lastStudiedAt: new Date().toISOString(),
        },
  );
}

/** Records a Line as drilled from memory in Drill Mode. Idempotent. */
export function markLineDrilled(
  storage: StorageRepository,
  courseId: string,
  lineId: string,
): Promise<OpeningProgress> {
  return storage.updateOpeningProgress(courseId, (current) =>
    current.drilledLineIds.includes(lineId)
      ? current
      : {
          ...current,
          drilledLineIds: [...current.drilledLineIds, lineId],
          lastStudiedAt: new Date().toISOString(),
        },
  );
}

/** Adds correctly answered Opening Move Quiz questions to the course's mastered set. Idempotent union. */
export function recordQuizMastery(
  storage: StorageRepository,
  courseId: string,
  newlyMasteredIds: readonly string[],
): Promise<OpeningProgress> {
  return storage.updateOpeningProgress(courseId, (current) => ({
    ...current,
    masteredQuizQuestionIds: [
      ...new Set([...current.masteredQuizQuestionIds, ...newlyMasteredIds]),
    ],
    lastStudiedAt: new Date().toISOString(),
  }));
}

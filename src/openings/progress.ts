import type { OpeningProgress } from '../domain';
import type { StorageRepository } from '../storage';

export function emptyOpeningProgress(courseId: string): OpeningProgress {
  return { courseId, bookmarked: false, completedLineIds: [], drilledLineIds: [] };
}

/** Flips the bookmark on an Opening Course, keeping any Line progress already stored. */
export async function toggleCourseBookmark(
  storage: StorageRepository,
  courseId: string,
): Promise<OpeningProgress> {
  const current = (await storage.getOpeningProgress(courseId)) ?? emptyOpeningProgress(courseId);
  const next: OpeningProgress = { ...current, bookmarked: !current.bookmarked };
  await storage.saveOpeningProgress(next);
  return next;
}

/** Records a Line as learned in Learn Mode. Idempotent. */
export async function markLineLearned(
  storage: StorageRepository,
  courseId: string,
  lineId: string,
): Promise<OpeningProgress> {
  const current = (await storage.getOpeningProgress(courseId)) ?? emptyOpeningProgress(courseId);
  if (current.completedLineIds.includes(lineId)) {
    return current;
  }
  const next: OpeningProgress = {
    ...current,
    completedLineIds: [...current.completedLineIds, lineId],
    lastStudiedAt: new Date().toISOString(),
  };
  await storage.saveOpeningProgress(next);
  return next;
}

/** Records a Line as drilled from memory in Drill Mode. Idempotent. */
export async function markLineDrilled(
  storage: StorageRepository,
  courseId: string,
  lineId: string,
): Promise<OpeningProgress> {
  const current = (await storage.getOpeningProgress(courseId)) ?? emptyOpeningProgress(courseId);
  if (current.drilledLineIds.includes(lineId)) {
    return current;
  }
  const next: OpeningProgress = {
    ...current,
    drilledLineIds: [...current.drilledLineIds, lineId],
    lastStudiedAt: new Date().toISOString(),
  };
  await storage.saveOpeningProgress(next);
  return next;
}

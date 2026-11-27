import type { CheckmateProgress } from '../domain';
import type { StorageRepository } from '../storage';
import { emptyCheckmateProgress } from '../storage/normalize';

export { emptyCheckmateProgress };

/** Flips the bookmark on a Checkmate Pattern, keeping any progress already stored. */
export function togglePatternBookmark(
  storage: StorageRepository,
  patternId: string,
): Promise<CheckmateProgress> {
  return storage.updateCheckmateProgress(patternId, (current) => ({
    ...current,
    bookmarked: !current.bookmarked,
  }));
}

/** Records a Checkmate Pattern as learned in Learn Mode. Idempotent. */
export function markPatternLearned(
  storage: StorageRepository,
  patternId: string,
): Promise<CheckmateProgress> {
  return storage.updateCheckmateProgress(patternId, (current) =>
    current.learned
      ? current
      : { ...current, learned: true, lastStudiedAt: new Date().toISOString() },
  );
}

/** Records a Drill Mode exercise as solved. Idempotent. */
export function recordPatternDrillCompletion(
  storage: StorageRepository,
  patternId: string,
  exerciseId: string,
): Promise<CheckmateProgress> {
  return storage.updateCheckmateProgress(patternId, (current) =>
    current.drilledExerciseIds.includes(exerciseId)
      ? current
      : {
          ...current,
          drilledExerciseIds: [...current.drilledExerciseIds, exerciseId],
          lastStudiedAt: new Date().toISOString(),
        },
  );
}

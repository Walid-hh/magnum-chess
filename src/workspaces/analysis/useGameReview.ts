import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameReviewRecord, GameSource } from '../../domain';
import { isAbortError, type EngineAdapter } from '../../engine';
import { runGameReview, type GameReviewProgress } from '../../review';
import type { StorageRepository } from '../../storage';

export type GameReviewStatus = 'idle' | 'running' | 'error';

export interface GameReviewController {
  status: GameReviewStatus;
  progress: GameReviewProgress | null;
  error: string | null;
  /** The Game Review shown in the workspace (just completed or reopened). */
  review: GameReviewRecord | null;
  /** Game Reviews saved on this device, newest first. */
  savedReviews: GameReviewRecord[];
  run: (pgn: string, source?: GameSource) => Promise<void>;
  cancel: () => void;
  open: (review: GameReviewRecord) => void;
  openById: (id: string) => Promise<GameReviewRecord | null>;
  close: () => void;
  /** Persist an updated Game Review (e.g. Retry Drill progress) and show it. */
  save: (review: GameReviewRecord) => Promise<void>;
}

/**
 * Drive a Game Review from the UI: one run at a time, cancellable, aborted on unmount so the
 * worker pool never outlives the workspace. Completed reviews are saved through `storage`.
 */
export function useGameReview(
  engineFactory: () => EngineAdapter | null,
  storage: StorageRepository,
): GameReviewController {
  const [status, setStatus] = useState<GameReviewStatus>('idle');
  const [progress, setProgress] = useState<GameReviewProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [review, setReview] = useState<GameReviewRecord | null>(null);
  const [savedReviews, setSavedReviews] = useState<GameReviewRecord[]>([]);
  const controllerRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(true);

  const refreshSaved = useCallback(async () => {
    try {
      const list = await storage.listGameReviews();
      if (mountedRef.current) setSavedReviews(list);
    } catch {
      // Saved reviews are unavailable (storage failure); keep the current list.
    }
  }, [storage]);

  useEffect(() => {
    mountedRef.current = true;
    void refreshSaved();
    return () => {
      mountedRef.current = false;
      controllerRef.current?.abort();
      controllerRef.current = null;
    };
  }, [refreshSaved]);

  const run = useCallback(
    async (pgn: string, source?: GameSource) => {
      controllerRef.current?.abort();
      const controller = new AbortController();
      controllerRef.current = controller;
      setStatus('running');
      setError(null);
      setProgress(null);
      let saveFailed = false;
      try {
        const record = await runGameReview(pgn, {
          engineFactory,
          storage,
          onSaveError: () => {
            saveFailed = true;
          },
          ...(source ? { source } : {}),
          signal: controller.signal,
          onProgress: (next) => {
            if (!controller.signal.aborted && mountedRef.current) setProgress(next);
          },
        });
        if (controller.signal.aborted || !mountedRef.current) return;
        setReview(record);
        setStatus('idle');
        if (saveFailed) {
          setError('The Game Review finished but could not be saved on this device.');
        }
        await refreshSaved();
      } catch (caught) {
        if (!mountedRef.current || controllerRef.current !== controller) return;
        if (isAbortError(caught)) {
          setStatus('idle');
        } else {
          setStatus('error');
          setError(caught instanceof Error ? caught.message : 'The Game Review failed.');
        }
      } finally {
        if (controllerRef.current === controller) {
          controllerRef.current = null;
          if (mountedRef.current) setProgress(null);
        }
      }
    },
    [engineFactory, storage, refreshSaved],
  );

  const cancel = useCallback(() => {
    controllerRef.current?.abort();
  }, []);

  /** Abort any in-flight Game Review so a discarded game never saves or replaces the UI. */
  const abortActive = useCallback(() => {
    const controller = controllerRef.current;
    if (!controller) return;
    controllerRef.current = null;
    controller.abort();
    setStatus('idle');
    setProgress(null);
  }, []);

  const open = useCallback(
    (record: GameReviewRecord) => {
      abortActive();
      setReview(record);
      setError(null);
    },
    [abortActive],
  );

  const openById = useCallback(
    async (id: string) => {
      let record: GameReviewRecord | null;
      try {
        record = await storage.getGameReview(id);
      } catch {
        record = null;
      }
      if (!mountedRef.current) return null;
      if (record) {
        setReview(record);
        setError(null);
      } else {
        setError('That saved Game Review could not be found.');
      }
      return record;
    },
    [storage],
  );

  const close = useCallback(() => {
    abortActive();
    setReview(null);
  }, [abortActive]);

  const save = useCallback(
    async (record: GameReviewRecord) => {
      let saved = true;
      try {
        await storage.saveGameReview(record);
      } catch {
        saved = false;
      }
      if (!mountedRef.current) return;
      setReview((current) => (current?.id === record.id ? record : current));
      if (!saved) {
        setError('Progress could not be saved on this device.');
        return;
      }
      await refreshSaved();
    },
    [storage, refreshSaved],
  );

  return {
    status,
    progress,
    error,
    review,
    savedReviews,
    run,
    cancel,
    open,
    openById,
    close,
    save,
  };
}

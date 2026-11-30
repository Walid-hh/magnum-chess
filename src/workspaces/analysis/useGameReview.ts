import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameReviewRecord, GameSource } from '../../domain';
import { isAbortError, type EngineAdapter } from '../../engine';
import { runGameReview, type GameReviewProgress, type RunGameReviewOptions } from '../../review';
import type { StorageRepository } from '../../storage';

export type GameReviewStatus = 'idle' | 'running' | 'error';

/** Known player avatars forwarded when starting a Game Review. */
export type GameReviewAvatars = Pick<RunGameReviewOptions, 'whiteAvatarUrl' | 'blackAvatarUrl'>;

export interface GameReviewController {
  status: GameReviewStatus;
  progress: GameReviewProgress | null;
  error: string | null;
  /** The Game Review shown in the workspace (just completed or reopened). */
  review: GameReviewRecord | null;
  /** Game Reviews saved on this device, newest first. */
  savedReviews: GameReviewRecord[];
  run: (pgn: string, source?: GameSource, avatars?: GameReviewAvatars) => Promise<void>;
  cancel: () => void;
  open: (review: GameReviewRecord) => void;
  openById: (id: string) => Promise<GameReviewRecord | null>;
  close: () => void;
  /** Persist an updated Game Review and show it if it is the one on screen. */
  save: (review: GameReviewRecord) => Promise<void>;
  /**
   * Apply `updater` to the latest version of `fallback`'s Game Review (`fallback` itself when a
   * different review is current), then save the result. A `null` result saves nothing.
   */
  patch: (
    fallback: GameReviewRecord,
    updater: (current: GameReviewRecord) => GameReviewRecord | null,
  ) => Promise<void>;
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
  /**
   * The newest version of the current review, ahead of the next render. Only the callbacks that
   * change the review write it, so a render never reverts an update whose save is still pending.
   */
  const reviewRef = useRef<GameReviewRecord | null>(null);
  /** Newest written record per review id in this session, so stale list/storage reads never roll it back. */
  const latestByIdRef = useRef(new Map<string, GameReviewRecord>());
  /** Tail of the pending writes; it never rejects. */
  const saveQueueRef = useRef<Promise<void>>(Promise.resolve());
  const pendingWritesRef = useRef(0);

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
    async (pgn: string, source?: GameSource, avatars?: GameReviewAvatars) => {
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
          ...avatars,
          signal: controller.signal,
          onProgress: (next) => {
            if (!controller.signal.aborted && mountedRef.current) setProgress(next);
          },
        });
        if (controller.signal.aborted || !mountedRef.current) return;
        latestByIdRef.current.set(record.id, record);
        reviewRef.current = record;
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
      const latest = latestByIdRef.current.get(record.id) ?? record;
      reviewRef.current = latest;
      setReview(latest);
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
      const latest = latestByIdRef.current.get(id) ?? record;
      if (latest) {
        reviewRef.current = latest;
        setReview(latest);
        setError(null);
      } else {
        setError('That saved Game Review could not be found.');
      }
      return latest;
    },
    [storage],
  );

  const close = useCallback(() => {
    abortActive();
    reviewRef.current = null;
    setReview(null);
  }, [abortActive]);

  /**
   * Write `record` after every earlier write, so an older version never lands last. With nothing
   * pending the write starts at once, so a following read already sees it.
   */
  const enqueueSave = useCallback(
    async (record: GameReviewRecord) => {
      latestByIdRef.current.set(record.id, record);
      const write = () => storage.saveGameReview(record);
      const started =
        pendingWritesRef.current === 0
          ? new Promise<void>((resolve) => resolve(write()))
          : saveQueueRef.current.then(write);
      pendingWritesRef.current += 1;
      const saved = started.then(
        () => {
          pendingWritesRef.current -= 1;
          return true;
        },
        () => {
          pendingWritesRef.current -= 1;
          if (mountedRef.current) setError('Progress could not be saved on this device.');
          return false;
        },
      );
      saveQueueRef.current = saved.then(() => undefined);
      if ((await saved) && mountedRef.current) await refreshSaved();
    },
    [storage, refreshSaved],
  );

  const save = useCallback(
    (record: GameReviewRecord) => {
      latestByIdRef.current.set(record.id, record);
      if (reviewRef.current?.id === record.id) reviewRef.current = record;
      setReview((current) => (current?.id === record.id ? record : current));
      return enqueueSave(record);
    },
    [enqueueSave],
  );

  const patch = useCallback(
    (
      fallback: GameReviewRecord,
      updater: (current: GameReviewRecord) => GameReviewRecord | null,
    ) => {
      const base =
        latestByIdRef.current.get(fallback.id) ??
        (reviewRef.current?.id === fallback.id ? reviewRef.current : fallback);
      const next = updater(base);
      if (next === null) return Promise.resolve();
      latestByIdRef.current.set(next.id, next);
      if (reviewRef.current?.id === next.id) reviewRef.current = next;
      setReview((current) => (current?.id === next.id ? next : current));
      return enqueueSave(next);
    },
    [enqueueSave],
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
    patch,
  };
}

import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameReviewRecord } from '../../domain';
import type { EngineAdapter } from '../../engine';
import {
  createRetryDrill,
  currentRetryMoment,
  evaluateRetryAttempt,
  extractRetryDrillMoments,
  isCurrentMomentSolved,
  isRetryDrillComplete,
  nextRetryMoment,
  recordRetryAttempt,
  requestRetryHint,
  revealRetryBest,
  summarizeRetryDrill,
  type RetryDrillSide,
  type RetryDrillState,
  type RetryDrillSummary,
} from '../../review';

export interface RetryDrillController {
  state: RetryDrillState | null;
  side: RetryDrillSide | null;
  /** Position after the attempt being judged by Stockfish, if any. */
  pendingFen: string | null;
  error: string | null;
  /** Start a Retry Drill; returns false when the side has no moments to retry. */
  start: (review: GameReviewRecord, side: RetryDrillSide) => boolean;
  attempt: (uci: string, fenAfter: string) => void;
  hint: () => void;
  reveal: () => void;
  next: () => void;
  /** Clear the last rejected attempt so the player can try again. */
  retry: () => void;
  exit: () => void;
}

/**
 * Drive a Retry Drill: one dedicated engine per drill (disposed on exit/unmount), one attempt
 * judged at a time, and `onComplete` called once when the last moment is passed.
 */
export function useRetryDrill(
  engineFactory: () => EngineAdapter | null,
  onComplete: (review: GameReviewRecord, summary: RetryDrillSummary) => void,
): RetryDrillController {
  const [state, setState] = useState<RetryDrillState | null>(null);
  const [side, setSide] = useState<RetryDrillSide | null>(null);
  const [pendingFen, setPendingFen] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const engineRef = useRef<EngineAdapter | null>(null);
  const reviewRef = useRef<GameReviewRecord | null>(null);
  const tokenRef = useRef(0);
  const onCompleteRef = useRef(onComplete);
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const disposeEngine = useCallback(() => {
    engineRef.current?.dispose();
    engineRef.current = null;
  }, []);

  useEffect(() => disposeEngine, [disposeEngine]);

  const exit = useCallback(() => {
    tokenRef.current++;
    disposeEngine();
    reviewRef.current = null;
    setState(null);
    setSide(null);
    setPendingFen(null);
    setError(null);
  }, [disposeEngine]);

  const start = useCallback(
    (review: GameReviewRecord, drillSide: RetryDrillSide) => {
      const moments = extractRetryDrillMoments(review, drillSide);
      if (moments.length === 0) return false;
      tokenRef.current++;
      disposeEngine();
      try {
        engineRef.current = engineFactory();
      } catch {
        engineRef.current = null;
      }
      reviewRef.current = review;
      setState(createRetryDrill(moments));
      setSide(drillSide);
      setPendingFen(null);
      setError(null);
      return true;
    },
    [engineFactory, disposeEngine],
  );

  const attempt = useCallback(
    (uci: string, fenAfter: string) => {
      if (!state || pendingFen) return;
      const moment = currentRetryMoment(state);
      if (!moment || isCurrentMomentSolved(state)) return;
      const token = ++tokenRef.current;
      setPendingFen(fenAfter);
      setError(null);
      evaluateRetryAttempt(engineRef.current, moment, uci).then(
        (result) => {
          if (tokenRef.current !== token) return;
          setPendingFen(null);
          setState((prev) => (prev ? recordRetryAttempt(prev, result) : prev));
        },
        (caught: unknown) => {
          if (tokenRef.current !== token) return;
          setPendingFen(null);
          setError(caught instanceof Error ? caught.message : 'Could not evaluate that move.');
        },
      );
    },
    [state, pendingFen],
  );

  const next = useCallback(() => {
    if (!state || pendingFen) return;
    const advanced = nextRetryMoment(state);
    setState(advanced);
    if (isRetryDrillComplete(advanced) && reviewRef.current) {
      disposeEngine();
      onCompleteRef.current(reviewRef.current, summarizeRetryDrill(advanced));
    }
  }, [state, pendingFen, disposeEngine]);

  const hint = useCallback(() => setState((prev) => (prev ? requestRetryHint(prev) : prev)), []);
  const reveal = useCallback(() => setState((prev) => (prev ? revealRetryBest(prev) : prev)), []);
  const retry = useCallback(
    () =>
      setState((prev) =>
        prev && prev.lastAttempt?.verdict !== 'accepted' ? { ...prev, lastAttempt: null } : prev,
      ),
    [],
  );

  return { state, side, pendingFen, error, start, attempt, hint, reveal, next, retry, exit };
}

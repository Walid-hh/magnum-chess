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
  type RetryDrillMode,
  type RetryDrillSide,
  type RetryDrillState,
} from '../../review';

export interface RetryDrillController {
  state: RetryDrillState | null;
  side: RetryDrillSide | null;
  /** Position after the attempt being judged by Stockfish, if any. */
  pendingFen: string | null;
  error: string | null;
  /** Positions the side has in the Game Review, including any this drill leaves out as solved. */
  totalPositions: number;
  /**
   * Start a Retry Drill on the unsolved positions, or on every position when all are solved.
   * Returns false when the side has no positions to retry.
   */
  start: (review: GameReviewRecord, side: RetryDrillSide) => boolean;
  /** Restart the current Retry Drill with every position, solved ones included. */
  replayAll: () => void;
  attempt: (uci: string, fenAfter: string) => void;
  hint: () => void;
  reveal: () => void;
  next: () => void;
  /** Clear the last rejected attempt so the player can try again. */
  retry: () => void;
  exit: () => void;
}

/**
 * Drive a Retry Drill: one dedicated engine per drill (disposed on exit, completion or unmount),
 * one attempt judged at a time. `onSolved` is called as soon as each position is solved, so
 * leaving a drill early keeps its progress. Each solved ply is reported once per drill.
 */
export function useRetryDrill(
  engineFactory: () => EngineAdapter | null,
  onSolved: (review: GameReviewRecord, solvedPlies: number[]) => void,
): RetryDrillController {
  const [state, setState] = useState<RetryDrillState | null>(null);
  const [side, setSide] = useState<RetryDrillSide | null>(null);
  const [pendingFen, setPendingFen] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [totalPositions, setTotalPositions] = useState(0);
  const engineRef = useRef<EngineAdapter | null>(null);
  const reviewRef = useRef<GameReviewRecord | null>(null);
  const tokenRef = useRef(0);
  /** Solved plies of the running drill already passed to `onSolved`. */
  const reportedPliesRef = useRef(new Set<number>());
  const onSolvedRef = useRef(onSolved);
  useEffect(() => {
    onSolvedRef.current = onSolved;
  }, [onSolved]);

  useEffect(() => {
    const review = reviewRef.current;
    if (!state || !review) return;
    const reported = reportedPliesRef.current;
    const fresh = summarizeRetryDrill(state).solvedPlies.filter((ply) => !reported.has(ply));
    if (fresh.length === 0) return;
    for (const ply of fresh) reported.add(ply);
    onSolvedRef.current(review, fresh);
  }, [state]);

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

  const begin = useCallback(
    (review: GameReviewRecord, drillSide: RetryDrillSide, mode: RetryDrillMode) => {
      const all = extractRetryDrillMoments(review, drillSide, 'all');
      if (all.length === 0) return false;
      const remaining =
        mode === 'remaining' ? extractRetryDrillMoments(review, drillSide, 'remaining') : [];
      const moments = remaining.length > 0 ? remaining : all;
      tokenRef.current++;
      disposeEngine();
      try {
        engineRef.current = engineFactory();
      } catch {
        engineRef.current = null;
      }
      reviewRef.current = review;
      reportedPliesRef.current = new Set();
      setTotalPositions(all.length);
      setState(createRetryDrill(moments));
      setSide(drillSide);
      setPendingFen(null);
      setError(null);
      return true;
    },
    [engineFactory, disposeEngine],
  );

  const start = useCallback(
    (review: GameReviewRecord, drillSide: RetryDrillSide) => begin(review, drillSide, 'remaining'),
    [begin],
  );

  const replayAll = useCallback(() => {
    if (reviewRef.current && side) begin(reviewRef.current, side, 'all');
  }, [begin, side]);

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
    if (isRetryDrillComplete(advanced)) disposeEngine();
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

  return {
    state,
    side,
    pendingFen,
    error,
    totalPositions,
    start,
    replayAll,
    attempt,
    hint,
    reveal,
    next,
    retry,
    exit,
  };
}

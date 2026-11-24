import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_PUZZLE_STATS, type PuzzleStats } from '../domain';
import { getStorageRepository } from '../storage';
import { filterPuzzles, MIXED_FILTER, pickNextPuzzle, type PuzzleFilter } from './catalog';
import {
  createPuzzleSession,
  getAttemptResult,
  playOpponentReply,
  recordPuzzleOutcome,
  requestHint,
  submitPuzzleMove,
  type PuzzleSession,
} from './puzzleSession';
import type { Puzzle } from './types';

const OPPONENT_REPLY_DELAY_MS = 450;
const WRONG_MOVE_DISPLAY_MS = 650;

interface Attempt {
  /** Increments on every new attempt so each one records its outcome exactly once. */
  id: number;
  session: PuzzleSession;
}

export interface PuzzleTrainer {
  filter: PuzzleFilter;
  poolSize: number;
  session: PuzzleSession | null;
  /** Position to show: briefly the rejected move's position after a wrong move. */
  displayFen: string | null;
  stats: PuzzleStats;
  setFilter: (filter: PuzzleFilter) => void;
  submitMove: (uci: string, fenAfterMove: string) => void;
  requestHint: () => void;
  retry: () => void;
  nextPuzzle: () => void;
}

export function usePuzzleTrainer(): PuzzleTrainer {
  const [filter, setFilterState] = useState<PuzzleFilter>(MIXED_FILTER);
  const pool = useMemo(() => filterPuzzles(filter), [filter]);
  const [stats, setStats] = useState<PuzzleStats>(DEFAULT_PUZZLE_STATS);
  const [attempt, setAttempt] = useState<Attempt | null>(() => {
    const first = pickNextPuzzle(filterPuzzles(MIXED_FILTER));
    return first ? { id: 0, session: createPuzzleSession(first) } : null;
  });
  const [wrongFen, setWrongFen] = useState<string | null>(null);
  const recordedAttempt = useRef<number | null>(null);
  const attemptCounter = useRef(0);

  useEffect(() => {
    let cancelled = false;
    void getStorageRepository()
      .getPuzzleStats()
      .then(
        (loaded) => {
          if (!cancelled) setStats(loaded);
        },
        () => {
          // Stats unavailable (storage failure): keep training with the defaults.
        },
      );
    return () => {
      cancelled = true;
    };
  }, []);

  const startPuzzle = useCallback((puzzle: Puzzle | null) => {
    attemptCounter.current += 1;
    setWrongFen(null);
    setAttempt(
      puzzle ? { id: attemptCounter.current, session: createPuzzleSession(puzzle) } : null,
    );
  }, []);

  // Auto-play the opponent's reply after a correct move.
  useEffect(() => {
    if (attempt?.session.status !== 'opponentToMove') return;
    const timer = window.setTimeout(() => {
      setAttempt((current) =>
        current ? { ...current, session: playOpponentReply(current.session) } : current,
      );
    }, OPPONENT_REPLY_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [attempt]);

  // Briefly show a wrong move, then take it back.
  useEffect(() => {
    if (!wrongFen) return;
    const timer = window.setTimeout(() => setWrongFen(null), WRONG_MOVE_DISPLAY_MS);
    return () => window.clearTimeout(timer);
  }, [wrongFen]);

  // Persist each attempt's outcome once it is decided.
  useEffect(() => {
    if (!attempt || recordedAttempt.current === attempt.id) return;
    if (!getAttemptResult(attempt.session)) return;
    recordedAttempt.current = attempt.id;
    recordPuzzleOutcome(getStorageRepository(), attempt.session).then(
      (next) => {
        if (next) setStats(next);
      },
      () => {
        // The outcome could not be saved; the Puzzle itself still counts on screen.
      },
    );
  }, [attempt]);

  const submitMove = useCallback(
    (uci: string, fenAfterMove: string) => {
      if (!attempt) return;
      const session = submitPuzzleMove(attempt.session, uci);
      if (session.lastVerdict === 'wrong') setWrongFen(fenAfterMove);
      setAttempt({ ...attempt, session });
    },
    [attempt],
  );

  const hint = useCallback(() => {
    setAttempt((current) =>
      current ? { ...current, session: requestHint(current.session) } : current,
    );
  }, []);

  const retry = useCallback(() => {
    startPuzzle(attempt?.session.puzzle ?? null);
  }, [attempt, startPuzzle]);

  const nextPuzzle = useCallback(() => {
    startPuzzle(
      pickNextPuzzle(pool, {
        currentId: attempt?.session.puzzle.id,
        solvedIds: [...stats.solvedPuzzleIds, ...stats.assistedPuzzleIds],
      }),
    );
  }, [attempt, pool, startPuzzle, stats]);

  const setFilter = useCallback(
    (next: PuzzleFilter) => {
      setFilterState(next);
      startPuzzle(
        pickNextPuzzle(filterPuzzles(next), {
          solvedIds: [...stats.solvedPuzzleIds, ...stats.assistedPuzzleIds],
        }),
      );
    },
    [startPuzzle, stats],
  );

  return {
    filter,
    poolSize: pool.length,
    session: attempt?.session ?? null,
    displayFen: wrongFen ?? attempt?.session.fen ?? null,
    stats,
    setFilter,
    submitMove,
    requestHint: hint,
    retry,
    nextPuzzle,
  };
}

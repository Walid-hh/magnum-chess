import { useEffect, useState } from 'react';
import type { EngineAdapter, EngineLine } from '../../engine';

export type EngineStatus = 'off' | 'unavailable' | 'thinking' | 'done' | 'error';

export interface EngineAnalysisState {
  status: EngineStatus;
  /** FEN the lines belong to; lines for another FEN are never returned. */
  fen: string;
  lines: EngineLine[];
  error?: string;
}

export interface UseEngineAnalysisOptions {
  enabled: boolean;
  multiPv: number;
  depth: number;
  /** Minimum milliseconds between streamed UI updates. */
  throttleMs?: number;
}

/**
 * Keep live engine lines in sync with the board position. Each FEN change supersedes the previous
 * search (the adapter stops it), and results that arrive for an old FEN are discarded.
 */
export function useEngineAnalysis(
  engine: EngineAdapter | null,
  fen: string,
  { enabled, multiPv, depth, throttleMs = 100 }: UseEngineAnalysisOptions,
): EngineAnalysisState {
  const [state, setState] = useState<EngineAnalysisState>({ status: 'off', fen, lines: [] });

  useEffect(() => {
    if (!engine) {
      setState({ status: 'unavailable', fen, lines: [] });
      return;
    }
    if (!enabled) {
      engine.stop();
      setState({ status: 'off', fen, lines: [] });
      return;
    }

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let latest: EngineLine[] = [];

    setState({ status: 'thinking', fen, lines: [] });

    const flush = () => {
      timer = null;
      if (!cancelled) {
        setState({ status: 'thinking', fen, lines: latest });
      }
    };

    engine
      .analyze(fen, {
        depth,
        multiPv,
        onUpdate: (lines) => {
          latest = lines;
          if (timer === null) {
            timer = setTimeout(flush, throttleMs);
          }
        },
      })
      .then((lines) => {
        if (cancelled) return;
        if (timer !== null) clearTimeout(timer);
        timer = null;
        setState({ status: 'done', fen, lines: lines.length > 0 ? lines : latest });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setState({
          status: 'error',
          fen,
          lines: latest,
          error: error instanceof Error ? error.message : 'The engine stopped unexpectedly.',
        });
      });

    return () => {
      cancelled = true;
      if (timer !== null) clearTimeout(timer);
    };
  }, [engine, fen, enabled, multiPv, depth, throttleMs]);

  if (!engine) return { status: 'unavailable', fen, lines: [] };
  if (!enabled) return { status: 'off', fen, lines: [] };
  if (state.fen !== fen || state.status === 'off' || state.status === 'unavailable') {
    return { status: 'thinking', fen, lines: [] };
  }
  return state;
}

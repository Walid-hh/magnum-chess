import {
  EngineDisposedError,
  type AnalyzeOptions,
  type EngineAdapter,
  type EngineLine,
  type EngineScore,
} from './types';

export type FakeEngineResponse =
  EngineLine[] | ((fen: string, options: AnalyzeOptions) => EngineLine[]);

export interface FakeEngineAdapterOptions {
  /** Scripted lines keyed by FEN. Keys match on the full FEN first, then on its first four fields. */
  positions?: Record<string, FakeEngineResponse>;
  /** Lines returned for any FEN without a scripted entry. Defaults to `[]`. */
  fallback?: FakeEngineResponse;
  /**
   * When true, searches stay running until `finish()`, `stop()`, `dispose()` or a newer `analyze` call,
   * which lets tests observe in-flight and cancelled searches. Otherwise searches resolve on the next microtask.
   */
  manual?: boolean;
}

export interface FakeEngineCall {
  fen: string;
  options: AnalyzeOptions;
}

interface RunningSearch {
  lines: EngineLine[];
  resolve: (lines: EngineLine[]) => void;
}

/** Build an EngineLine tersely in tests: `fakeLine(1, { cp: 35 }, ['e2e4', 'e7e5'])`. */
export function fakeLine(
  multipv: number,
  score: { cp: number } | { mate: number },
  pv: string[],
  depth = 20,
): EngineLine {
  const engineScore: EngineScore =
    'cp' in score ? { type: 'cp', value: score.cp } : { type: 'mate', value: score.mate };
  return { multipv, depth, score: engineScore, pv };
}

function positionKey(fen: string): string {
  return fen.trim().split(/\s+/).slice(0, 4).join(' ');
}

/**
 * Deterministic EngineAdapter for tests. Mirrors the real adapter's contract: lines are capped at
 * `multiPv` and sorted by rank, `onUpdate` fires before the search resolves, a new `analyze` call
 * supersedes the running one, and `dispose` makes later calls reject.
 */
export class FakeEngineAdapter implements EngineAdapter {
  readonly calls: FakeEngineCall[] = [];
  stopCount = 0;
  disposed = false;
  private readonly positions: Map<string, FakeEngineResponse>;
  private readonly fallback: FakeEngineResponse;
  private readonly manual: boolean;
  private running: RunningSearch | null = null;

  constructor(options: FakeEngineAdapterOptions = {}) {
    this.positions = new Map();
    for (const [fen, response] of Object.entries(options.positions ?? {})) {
      this.positions.set(fen.trim(), response);
      this.positions.set(positionKey(fen), response);
    }
    this.fallback = options.fallback ?? [];
    this.manual = options.manual ?? false;
  }

  /** Script (or re-script) the lines for a FEN. */
  setPosition(fen: string, response: FakeEngineResponse): void {
    this.positions.set(fen.trim(), response);
    this.positions.set(positionKey(fen), response);
  }

  get isSearching(): boolean {
    return this.running !== null;
  }

  analyze(fen: string, options: AnalyzeOptions = {}): Promise<EngineLine[]> {
    if (this.disposed) {
      return Promise.reject(new EngineDisposedError());
    }
    this.calls.push({ fen, options });
    this.endRunning();

    const response =
      this.positions.get(fen.trim()) ?? this.positions.get(positionKey(fen)) ?? this.fallback;
    const raw = typeof response === 'function' ? response(fen, options) : response;
    const multiPv = Math.max(1, options.multiPv ?? 1);
    const lines = raw
      .filter((line) => line.multipv <= multiPv)
      .sort((a, b) => a.multipv - b.multipv);

    return new Promise<EngineLine[]>((resolve) => {
      const search: RunningSearch = { lines, resolve };
      this.running = search;
      if (this.manual) {
        options.onUpdate?.(lines);
        return;
      }
      queueMicrotask(() => {
        if (this.running !== search) {
          return;
        }
        options.onUpdate?.(lines);
        this.endRunning();
      });
    });
  }

  /** Manual mode: complete the running search with its scripted lines. */
  finish(): void {
    this.endRunning();
  }

  stop(): void {
    this.stopCount++;
    this.endRunning();
  }

  dispose(): void {
    this.endRunning();
    this.disposed = true;
  }

  private endRunning(): void {
    const search = this.running;
    this.running = null;
    search?.resolve(search.lines);
  }
}

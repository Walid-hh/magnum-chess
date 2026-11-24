import { createStockfishEngine } from './StockfishWorkerAdapter';
import type { EngineAdapter } from './types';

/** ADR-0002: a Game Review evaluates plies across a small pool of 2–4 single-threaded engines. */
export const MIN_POOL_SIZE = 2;
export const MAX_POOL_SIZE = 4;

export class EngineUnavailableError extends Error {
  constructor() {
    super('Stockfish is unavailable in this browser (Web Workers or WebAssembly are missing).');
    this.name = 'EngineUnavailableError';
  }
}

/** Error thrown when a pool run is cancelled through its AbortSignal. */
export function createAbortError(): Error {
  const error = new Error('The operation was cancelled');
  error.name = 'AbortError';
  return error;
}

export function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError';
}

/**
 * Pool size for this device: the number of logical cores, clamped to 2–4. Falls back to 2 when the
 * browser does not report `navigator.hardwareConcurrency`.
 */
export function resolvePoolSize(hardwareConcurrency: number | undefined): number {
  if (!hardwareConcurrency || !Number.isFinite(hardwareConcurrency)) {
    return MIN_POOL_SIZE;
  }
  return Math.min(MAX_POOL_SIZE, Math.max(MIN_POOL_SIZE, Math.floor(hardwareConcurrency)));
}

export interface EngineWorkerPoolOptions {
  /** Creates one engine (one Web Worker). Defaults to the single-threaded Stockfish WASM build. */
  engineFactory?: () => EngineAdapter | null;
  /** Maximum engines alive at once; clamped to 2–4. Defaults to the device's core count via `resolvePoolSize`. */
  size?: number;
}

export interface PoolMapOptions {
  signal?: AbortSignal;
  /** Called after each item finishes, with the number of finished items. */
  onItemDone?: (completed: number, total: number) => void;
}

export type PoolTask<T, R> = (engine: EngineAdapter, item: T, index: number) => Promise<R>;

/**
 * Bounded pool of engines. `map` spreads items over at most `size` engines (each engine runs one
 * search at a time) and returns results in input order. Engines are created lazily and kept for
 * later `map` calls until `dispose()`, which terminates every worker.
 *
 * Cancelling through the AbortSignal stops every running search and rejects with an `AbortError`;
 * the caller still owns the pool and should `dispose()` it to release the workers.
 */
export class EngineWorkerPool {
  readonly size: number;
  private readonly engineFactory: () => EngineAdapter | null;
  private readonly engines: EngineAdapter[] = [];
  private disposed = false;

  constructor({ engineFactory = createStockfishEngine, size }: EngineWorkerPoolOptions = {}) {
    this.engineFactory = engineFactory;
    this.size =
      size === undefined
        ? resolvePoolSize(
            typeof navigator !== 'undefined' ? navigator.hardwareConcurrency : undefined,
          )
        : Math.min(MAX_POOL_SIZE, Math.max(MIN_POOL_SIZE, Math.floor(size)));
  }

  /** Number of engines currently alive. */
  get engineCount(): number {
    return this.engines.length;
  }

  async map<T, R>(
    items: readonly T[],
    task: PoolTask<T, R>,
    { signal, onItemDone }: PoolMapOptions = {},
  ): Promise<R[]> {
    if (this.disposed) {
      throw new Error('Engine pool has been disposed');
    }
    if (signal?.aborted) {
      throw createAbortError();
    }
    if (items.length === 0) {
      return [];
    }

    const workers = this.ensureEngines(Math.min(this.size, items.length));
    const results = new Array<R>(items.length);
    let next = 0;
    let completed = 0;
    let halted = false;

    const halt = () => {
      if (halted) return;
      halted = true;
      for (const engine of workers) engine.stop();
    };

    let removeAbortListener = () => {};
    const aborted = new Promise<never>((_, reject) => {
      if (!signal) return;
      const onAbort = () => {
        halt();
        reject(createAbortError());
      };
      signal.addEventListener('abort', onAbort, { once: true });
      removeAbortListener = () => signal.removeEventListener('abort', onAbort);
    });
    // The abort promise may never be awaited when the run finishes first.
    aborted.catch(() => {});

    const runWorker = async (engine: EngineAdapter) => {
      while (!halted && next < items.length) {
        const index = next++;
        results[index] = await task(engine, items[index] as T, index);
        if (halted) return;
        completed++;
        onItemDone?.(completed, items.length);
      }
    };

    try {
      await Promise.race([
        Promise.all(workers.map(runWorker)).catch((error: unknown) => {
          halt();
          throw error;
        }),
        aborted,
      ]);
    } finally {
      removeAbortListener();
    }
    if (signal?.aborted) {
      throw createAbortError();
    }
    return results;
  }

  /** Stop all searches and terminate every worker. The pool cannot be used afterwards. */
  dispose(): void {
    this.disposed = true;
    for (const engine of this.engines.splice(0)) {
      engine.dispose();
    }
  }

  private ensureEngines(count: number): EngineAdapter[] {
    while (this.engines.length < count) {
      const engine = this.engineFactory();
      if (!engine) {
        throw new EngineUnavailableError();
      }
      this.engines.push(engine);
    }
    return this.engines.slice(0, count);
  }
}

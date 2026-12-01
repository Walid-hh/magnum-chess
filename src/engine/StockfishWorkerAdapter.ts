import {
  EngineCrashedError,
  EngineDisposedError,
  type AnalyzeOptions,
  type EngineAdapter,
  type EngineLine,
} from './types';
import {
  buildGoCommand,
  formatSetOption,
  parseBestMove,
  parseUciInfo,
  sideToMoveFromFen,
  upsertLine,
  type SideToMove,
} from './uci';

/** Minimal surface of a Web Worker that speaks UCI over string messages. */
export interface UciWorker {
  postMessage(message: string): void;
  terminate(): void;
  onmessage: ((event: MessageEvent) => void) | null;
  onerror: ((event: Event) => void) | null;
}

export interface StockfishWorkerAdapterOptions {
  /** Factory for the worker. Defaults to the single-threaded lite Stockfish build served from `public/stockfish/`. */
  createWorker?: () => UciWorker;
  /** Depth used when `analyze` gets neither `depth` nor `movetime`. */
  defaultDepth?: number;
  /** How long to wait for `uciok`/`readyok` before treating the worker as crashed. */
  startupTimeoutMs?: number;
}

/** Default time limit for the UCI handshake (`uciok`, `readyok`). */
export const ENGINE_STARTUP_TIMEOUT_MS = 10_000;

/** File names of the single-threaded lite build (ADR-0002); copied into `public/stockfish/` by vite.config.ts. */
export const STOCKFISH_WORKER_FILE = 'stockfish-18-lite-single.js';

export function getStockfishWorkerUrl(): string {
  return `${import.meta.env.BASE_URL}stockfish/${STOCKFISH_WORKER_FILE}`;
}

export function isWebWorkerSupported(): boolean {
  return typeof Worker !== 'undefined' && typeof WebAssembly !== 'undefined';
}

interface SearchRequest {
  fen: string;
  side: SideToMove;
  options: AnalyzeOptions;
  multiPv: number;
  lines: Map<number, EngineLine>;
  latest: EngineLine[];
  goSent: boolean;
  stopRequested: boolean;
  settled: boolean;
  resolve: (lines: EngineLine[]) => void;
  reject: (error: Error) => void;
}

const DEFAULT_DEPTH = 18;

/**
 * Runs single-threaded Stockfish WASM in a dedicated Web Worker (no SharedArrayBuffer,
 * so no COOP/COEP headers needed). One search at a time; a new `analyze` call stops the
 * running search and waits for its `bestmove` before starting, so stray output from the
 * old search is never attributed to the new one.
 */
export class StockfishWorkerAdapter implements EngineAdapter {
  private readonly createWorker: () => UciWorker;
  private readonly defaultDepth: number;
  private readonly startupTimeoutMs: number;
  private worker: UciWorker | null = null;
  private uciReady: Promise<void> | null = null;
  private resolveUciReady: (() => void) | null = null;
  private readyWaiters: Array<() => void> = [];
  private appliedOptions = new Map<string, string>();
  private active: SearchRequest | null = null;
  private pending: SearchRequest | null = null;
  private disposed = false;

  constructor(options: StockfishWorkerAdapterOptions = {}) {
    this.createWorker =
      options.createWorker ?? (() => new Worker(getStockfishWorkerUrl()) as unknown as UciWorker);
    this.defaultDepth = options.defaultDepth ?? DEFAULT_DEPTH;
    this.startupTimeoutMs = options.startupTimeoutMs ?? ENGINE_STARTUP_TIMEOUT_MS;
  }

  analyze(fen: string, options: AnalyzeOptions = {}): Promise<EngineLine[]> {
    if (this.disposed) {
      return Promise.reject(new EngineDisposedError());
    }

    return new Promise<EngineLine[]>((resolve, reject) => {
      const request: SearchRequest = {
        fen,
        side: sideToMoveFromFen(fen),
        options,
        multiPv: Math.max(1, Math.floor(options.multiPv ?? 1)),
        lines: new Map(),
        latest: [],
        goSent: false,
        stopRequested: false,
        settled: false,
        resolve,
        reject,
      };

      if (this.pending) {
        this.settle(this.pending);
      }
      this.pending = request;

      if (this.active) {
        this.requestStop(this.active);
      } else {
        void this.startNext();
      }
    });
  }

  stop(): void {
    if (this.pending) {
      this.settle(this.pending);
      this.pending = null;
    }
    if (this.active) {
      this.requestStop(this.active);
    }
  }

  dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    if (this.pending) {
      this.settle(this.pending);
      this.pending = null;
    }
    if (this.active) {
      this.settle(this.active);
      this.active = null;
    }
    this.teardownWorker();
  }

  private requestStop(request: SearchRequest): void {
    if (request.stopRequested) {
      return;
    }
    request.stopRequested = true;
    if (request.goSent) {
      this.worker?.postMessage('stop');
    }
  }

  private settle(request: SearchRequest, error?: Error): void {
    if (request.settled) {
      return;
    }
    request.settled = true;
    if (error) {
      request.reject(error);
    } else {
      request.resolve(request.latest);
    }
  }

  private ensureWorker(): UciWorker {
    if (this.worker) {
      return this.worker;
    }
    const worker = this.createWorker();
    worker.onmessage = (event) => this.handleMessage(String(event.data));
    worker.onerror = (event) => {
      const message =
        event instanceof ErrorEvent && event.message ? event.message : 'Stockfish worker crashed';
      this.handleCrash(new EngineCrashedError(message));
    };
    this.worker = worker;
    this.uciReady = new Promise<void>((resolve) => {
      this.resolveUciReady = resolve;
    });
    worker.postMessage('uci');
    return worker;
  }

  private teardownWorker(): void {
    const worker = this.worker;
    this.worker = null;
    this.uciReady = null;
    this.resolveUciReady = null;
    this.readyWaiters = [];
    this.appliedOptions.clear();
    if (worker) {
      worker.onmessage = null;
      worker.onerror = null;
      try {
        worker.postMessage('quit');
      } catch {
        // Worker may already be gone.
      }
      worker.terminate();
    }
  }

  private handleCrash(error: Error): void {
    const active = this.active;
    const pending = this.pending;
    this.active = null;
    this.pending = null;
    this.teardownWorker();
    if (active) this.settle(active, error);
    if (pending) this.settle(pending, error);
  }

  private waitReady(worker: UciWorker): Promise<void> {
    return new Promise<void>((resolve) => {
      this.readyWaiters.push(resolve);
      worker.postMessage('isready');
    });
  }

  /**
   * Wait for a handshake reply; if the worker stays silent too long (a hung WASM load), treat it
   * as crashed so the search rejects instead of hanging forever.
   */
  private async withStartupTimeout(worker: UciWorker, ready: Promise<void> | null): Promise<void> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timedOut = new Promise<void>((resolve) => {
      timer = setTimeout(() => {
        if (this.worker === worker) {
          this.handleCrash(new EngineCrashedError('Stockfish did not start in time'));
        }
        resolve();
      }, this.startupTimeoutMs);
    });
    try {
      await Promise.race([ready, timedOut]);
    } finally {
      clearTimeout(timer);
    }
  }

  private async startNext(): Promise<void> {
    const request = this.pending;
    if (!request || this.active || this.disposed) {
      return;
    }
    this.pending = null;
    this.active = request;

    try {
      await this.runSearch(request);
    } catch (error) {
      // A worker that cannot be created or messaged must settle every search instead of hanging.
      if (this.active === request) {
        const message = error instanceof Error ? error.message : 'Stockfish worker could not start';
        this.handleCrash(new EngineCrashedError(message));
      }
    }
  }

  private async runSearch(request: SearchRequest): Promise<void> {
    const worker = this.ensureWorker();
    await this.withStartupTimeout(worker, this.uciReady);
    if (this.active !== request || this.worker !== worker) {
      return;
    }

    const desired: Record<string, string> = { MultiPV: String(request.multiPv) };
    for (const [name, value] of Object.entries(request.options.uciOptions ?? {})) {
      desired[name] = String(value);
    }
    for (const [name, value] of Object.entries(desired)) {
      if (this.appliedOptions.get(name) !== value) {
        worker.postMessage(formatSetOption(name, value));
        this.appliedOptions.set(name, value);
      }
    }
    worker.postMessage(`position fen ${request.fen}`);
    await this.withStartupTimeout(worker, this.waitReady(worker));
    if (this.active !== request || this.worker !== worker) {
      return;
    }

    if (request.stopRequested) {
      // Superseded or stopped before the search began: nothing to stop in the engine.
      this.finishActive();
      return;
    }

    const { depth, movetime } = request.options;
    worker.postMessage(
      buildGoCommand(
        depth === undefined && movetime === undefined
          ? { depth: this.defaultDepth }
          : { depth, movetime },
      ),
    );
    request.goSent = true;
  }

  private finishActive(): void {
    const request = this.active;
    this.active = null;
    if (request) {
      this.settle(request);
    }
    void this.startNext();
  }

  private handleMessage(line: string): void {
    if (line === 'uciok') {
      this.resolveUciReady?.();
      return;
    }
    if (line === 'readyok') {
      this.readyWaiters.shift()?.();
      return;
    }

    const request = this.active;
    if (!request || !request.goSent) {
      return;
    }

    if (line.startsWith('info ')) {
      const parsed = parseUciInfo(line, request.side);
      if (!parsed) {
        return;
      }
      request.latest = upsertLine(request.lines, parsed, request.multiPv);
      if (!request.stopRequested) {
        request.options.onUpdate?.(request.latest);
      }
      return;
    }

    if (parseBestMove(line)) {
      this.finishActive();
    }
  }
}

/** Create the browser Stockfish engine, or null where Web Workers/WASM are unavailable (e.g. jsdom). */
export function createStockfishEngine(
  options?: StockfishWorkerAdapterOptions,
): EngineAdapter | null {
  if (!options?.createWorker && !isWebWorkerSupported()) {
    return null;
  }
  return new StockfishWorkerAdapter(options);
}

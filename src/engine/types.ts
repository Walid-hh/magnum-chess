/**
 * Engine score normalized to White's perspective.
 *
 * - `cp`: centipawns, positive means White is better.
 * - `mate`: moves until mate, positive means White mates, negative means Black mates.
 *   `0` means the side to move is already checkmated; use the position's turn to tell who.
 */
export type EngineScore = { type: 'cp'; value: number } | { type: 'mate'; value: number };

export interface EngineLine {
  /** 1-based MultiPV rank (1 = best line). */
  multipv: number;
  depth: number;
  seldepth?: number;
  nodes?: number;
  score: EngineScore;
  /** Principal variation in UCI long algebraic notation, e.g. `['e2e4', 'e7e5']`. */
  pv: string[];
}

export type UciOptionValue = string | number | boolean;

export interface AnalyzeOptions {
  /** Stop at this depth. When neither `depth` nor `movetime` is set the adapter picks a default depth. */
  depth?: number;
  /** Stop after this many milliseconds. */
  movetime?: number;
  /** Number of principal variations to report (UCI `MultiPV`). Defaults to 1. */
  multiPv?: number;
  /** Extra UCI options sent with `setoption` before the search, e.g. `{ 'Skill Level': 5 }`. */
  uciOptions?: Record<string, UciOptionValue>;
  /** Called with the latest lines, sorted by MultiPV rank, each time the engine reports progress. */
  onUpdate?: (lines: EngineLine[]) => void;
}

/**
 * Seam between the app and a chess engine. Exactly one search runs at a time:
 * calling `analyze` again supersedes (stops) the previous search, whose promise
 * resolves with the lines it had found so far.
 */
export interface EngineAdapter {
  /** Analyze a FEN; resolves with the final lines (sorted by MultiPV rank) when the search ends or is stopped. */
  analyze(fen: string, options?: AnalyzeOptions): Promise<EngineLine[]>;
  /** Stop the running search, if any. Its `analyze` promise resolves with the lines found so far. */
  stop(): void;
  /** Stop any search and release the engine. Further `analyze` calls reject. */
  dispose(): void;
}

export class EngineDisposedError extends Error {
  constructor() {
    super('Engine has been disposed');
    this.name = 'EngineDisposedError';
  }
}

export class EngineCrashedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'EngineCrashedError';
  }
}

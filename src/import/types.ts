export type ImportPlatform = 'chesscom' | 'lichess';

export const IMPORT_PLATFORM_LABELS: Record<ImportPlatform, string> = {
  chesscom: 'Chess.com',
  lichess: 'Lichess',
};

export interface ImportedPlayer {
  username: string;
  rating?: number;
}

/** A public game fetched from Chess.com or Lichess, normalized for loading into Analysis. */
export interface ImportedGame {
  /** Platform-scoped id, e.g. `lichess:abcd1234`. */
  id: string;
  platform: ImportPlatform;
  white: ImportedPlayer;
  black: ImportedPlayer;
  /** PGN result: `1-0`, `0-1`, `1/2-1/2` or `*`. */
  result: string;
  /** Human-readable time control, e.g. `3+2`, `10+0` or `Daily`. */
  timeControl: string;
  /** ISO timestamp of when the game ended (or started when unknown). */
  playedAt: string;
  pgn: string;
  url: string;
}

/** Seam for fetching recent public games; inject a fake in tests. */
export interface GameImportAdapter {
  /** Most recent games first, at most `limit` of them. Rejects with an `ImportError`. */
  fetchRecentGames(
    platform: ImportPlatform,
    username: string,
    limit?: number,
    options?: FetchRecentGamesOptions,
  ): Promise<ImportedGame[]>;
  /**
   * A player's public avatar URL (Chess.com only). Never rejects: resolves to `undefined` on any
   * failure, including abort and timeout.
   */
  fetchPlayerAvatar?(
    platform: ImportPlatform,
    username: string,
    options?: FetchRecentGamesOptions,
  ): Promise<string | undefined>;
}

export interface FetchRecentGamesOptions {
  /** Aborting rejects with an `AbortError` and cancels in-flight requests. */
  signal?: AbortSignal;
  /** Gives up with a network `ImportError` after this long. Defaults to 15 seconds. */
  timeoutMs?: number;
}

export type ImportErrorCode =
  'invalid-username' | 'not-found' | 'empty' | 'rate-limited' | 'network' | 'unknown';

export const PASTE_PGN_FALLBACK =
  'You can still download the PGN from the site and paste it under “Paste PGN / FEN”.';

export class ImportError extends Error {
  readonly code: ImportErrorCode;

  constructor(code: ImportErrorCode, message: string) {
    super(message);
    this.name = 'ImportError';
    this.code = code;
  }
}

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

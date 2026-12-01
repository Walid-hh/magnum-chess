import { isTrustedChesscomAvatarUrl } from '../domain';
import {
  IMPORT_PLATFORM_LABELS,
  ImportError,
  PASTE_PGN_FALLBACK,
  type FetchLike,
  type FetchRecentGamesOptions,
  type GameImportAdapter,
  type ImportErrorCode,
  type ImportPlatform,
  type ImportedGame,
  type ImportedPlayer,
} from './types';

export const DEFAULT_IMPORT_LIMIT = 20;
/** Chess.com serves one archive per month; look back at most this many months. */
export const CHESSCOM_MAX_ARCHIVES = 3;
/** Default time limit for each request of an import. */
export const DEFAULT_IMPORT_TIMEOUT_MS = 15_000;

const USERNAME_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{1,29}$/;

function importError(
  code: ImportErrorCode,
  platform: ImportPlatform,
  username: string,
  detail?: string,
): ImportError {
  const site = IMPORT_PLATFORM_LABELS[platform];
  const messages: Record<ImportErrorCode, string> = {
    'invalid-username': `“${username}” is not a valid ${site} username. Usernames use 2–30 letters, digits, “_” or “-”.`,
    'not-found': `No ${site} player named “${username}” was found. Check the spelling.`,
    empty: `${site} has no recent public standard games for “${username}”.`,
    'rate-limited': `${site} is rate-limiting requests right now. Wait a minute and try again.`,
    network: `Could not reach ${site}. Check your connection and try again.`,
    unknown: `${site} returned an unexpected response${detail ? ` (${detail})` : ''}.`,
  };
  return new ImportError(code, `${messages[code]} ${PASTE_PGN_FALLBACK}`);
}

/** `600` → `10+0`, `180+2` → `3+2`, `30` → `0.5+0`. */
function formatClock(initialSeconds: number, incrementSeconds: number): string {
  const minutes = initialSeconds / 60;
  const label = Number.isInteger(minutes) ? String(minutes) : String(Number(minutes.toFixed(2)));
  return `${label}+${incrementSeconds}`;
}

function pgnHeader(pgn: string, name: string): string | undefined {
  return new RegExp(`^\\[${name} "([^"]*)"\\]`, 'm').exec(pgn)?.[1];
}

/** ISO timestamp for epoch milliseconds from an API row; the epoch for missing or bad values. */
function isoTime(ms: unknown): string {
  const date = new Date(typeof ms === 'number' && Number.isFinite(ms) ? ms : 0);
  return Number.isNaN(date.getTime()) ? new Date(0).toISOString() : date.toISOString();
}

function abortError(): Error {
  const error = new Error('The import was cancelled');
  error.name = 'AbortError';
  return error;
}

interface Context {
  fetch: FetchLike;
  platform: ImportPlatform;
  username: string;
  /** Aborts on caller cancel or timeout. */
  signal: AbortSignal;
  /** True once the caller (not the timeout) cancelled. */
  cancelled: () => boolean;
}

/** What every request of one import shares; each request adds its own `signal`. */
interface ImportContext extends Omit<Context, 'signal'> {
  callerSignal?: AbortSignal;
  timeoutMs: number;
}

/** Run one request, including reading its body, within its own time limit. */
async function withTimeout<T>(
  { callerSignal, timeoutMs, ...shared }: ImportContext,
  run: (ctx: Context) => Promise<T>,
): Promise<T> {
  if (callerSignal?.aborted) throw abortError();
  const controller = new AbortController();
  const onCallerAbort = () => controller.abort();
  callerSignal?.addEventListener('abort', onCallerAbort);
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await run({ ...shared, signal: controller.signal });
  } finally {
    clearTimeout(timer);
    callerSignal?.removeEventListener('abort', onCallerAbort);
  }
}

/** Map a failed or aborted request to the right error: AbortError on cancel, else `fallback`. */
function failure(ctx: Context, fallback: ImportErrorCode, detail?: string): Error {
  if (ctx.cancelled()) return abortError();
  if (ctx.signal.aborted) return importError('network', ctx.platform, ctx.username);
  return importError(fallback, ctx.platform, ctx.username, detail);
}

async function request(ctx: Context, url: string, init?: RequestInit): Promise<Response> {
  let response: Response;
  try {
    response = await ctx.fetch(url, { ...init, signal: ctx.signal });
  } catch {
    throw failure(ctx, 'network');
  }
  if (response.ok) return response;
  if (response.status === 404 || response.status === 410) {
    throw importError('not-found', ctx.platform, ctx.username);
  }
  if (response.status === 429) throw importError('rate-limited', ctx.platform, ctx.username);
  throw importError('unknown', ctx.platform, ctx.username, `HTTP ${response.status}`);
}

async function readJson<T>(ctx: Context, response: Response): Promise<T> {
  try {
    return (await response.json()) as T;
  } catch {
    throw failure(ctx, 'unknown', 'malformed JSON');
  }
}

// ---- Chess.com -------------------------------------------------------------------------------

interface ChesscomPlayer {
  username?: string;
  rating?: number;
  result?: string;
}

interface ChesscomGame {
  url?: string;
  uuid?: string;
  pgn?: string;
  time_control?: string;
  end_time?: number;
  rules?: string;
  white?: ChesscomPlayer;
  black?: ChesscomPlayer;
}

const CHESSCOM_DRAWS = new Set([
  'agreed',
  'repetition',
  'stalemate',
  'insufficient',
  '50move',
  'timevsinsufficient',
]);

function chesscomPlayer(player: ChesscomPlayer | undefined, fallback: string): ImportedPlayer {
  return {
    username: player?.username ?? fallback,
    ...(typeof player?.rating === 'number' ? { rating: player.rating } : {}),
  };
}

function chesscomResult(game: ChesscomGame, pgn: string): string {
  if (game.white?.result === 'win') return '1-0';
  if (game.black?.result === 'win') return '0-1';
  if (game.white?.result && CHESSCOM_DRAWS.has(game.white.result)) return '1/2-1/2';
  return pgnHeader(pgn, 'Result') ?? '*';
}

function chesscomTimeControl(raw: string | undefined): string {
  if (!raw) return 'Unknown';
  if (raw.includes('/')) return 'Daily';
  const [base, increment] = raw.split('+').map(Number);
  if (base === undefined || Number.isNaN(base)) return raw;
  return formatClock(base, increment && !Number.isNaN(increment) ? increment : 0);
}

/** Normalize one Chess.com archive game; `null` for variants and games without a PGN. */
export function normalizeChesscomGame(game: ChesscomGame | null): ImportedGame | null {
  if (!game || typeof game !== 'object') return null;
  if (typeof game.pgn !== 'string' || !game.pgn || (game.rules && game.rules !== 'chess')) {
    return null;
  }
  const url = typeof game.url === 'string' ? game.url : '';
  const id = game.uuid ?? url.split('/').pop() ?? '';
  return {
    id: `chesscom:${id}`,
    platform: 'chesscom',
    white: chesscomPlayer(game.white, pgnHeader(game.pgn, 'White') ?? 'White'),
    black: chesscomPlayer(game.black, pgnHeader(game.pgn, 'Black') ?? 'Black'),
    result: chesscomResult(game, game.pgn),
    timeControl: chesscomTimeControl(game.time_control),
    playedAt: isoTime(typeof game.end_time === 'number' ? game.end_time * 1000 : 0),
    pgn: game.pgn,
    url,
  };
}

/** Only fetch archive URLs that point at Chess.com's public player API. */
function isChesscomArchiveUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  try {
    const url = new URL(value);
    return (
      url.protocol === 'https:' &&
      url.hostname === 'api.chess.com' &&
      url.pathname.startsWith('/pub/player/')
    );
  } catch {
    return false;
  }
}

/** Normalize each row on its own so one malformed row never aborts the whole import. */
function normalizeRows<T>(rows: unknown, normalize: (row: T) => ImportedGame | null) {
  if (!Array.isArray(rows)) return [];
  const games: ImportedGame[] = [];
  for (const row of rows) {
    try {
      const game = normalize(row as T);
      if (game) games.push(game);
    } catch {
      // Skip the malformed row.
    }
  }
  return games;
}

function getJson<T>(context: ImportContext, url: string): Promise<T> {
  return withTimeout(context, async (ctx) => readJson<T>(ctx, await request(ctx, url)));
}

async function fetchChesscom(context: ImportContext, limit: number): Promise<ImportedGame[]> {
  const user = encodeURIComponent(context.username.toLowerCase());
  const body = await getJson<{ archives?: unknown } | null>(
    context,
    `https://api.chess.com/pub/player/${user}/games/archives`,
  );
  const archives = Array.isArray(body?.archives) ? body.archives : [];
  const recent = archives.filter(isChesscomArchiveUrl).slice(-CHESSCOM_MAX_ARCHIVES).reverse();
  const games: ImportedGame[] = [];
  for (const archiveUrl of recent) {
    const raw = await getJson<{ games?: unknown } | null>(context, archiveUrl);
    const normalized = normalizeRows(raw?.games, normalizeChesscomGame).sort((a, b) =>
      b.playedAt.localeCompare(a.playedAt),
    );
    games.push(...normalized);
    if (games.length >= limit) break;
  }
  return games.slice(0, limit);
}

// ---- Lichess ---------------------------------------------------------------------------------

interface LichessPlayer {
  user?: { name?: string };
  aiLevel?: number;
  rating?: number;
}

interface LichessGame {
  id?: string;
  variant?: string;
  speed?: string;
  status?: string;
  createdAt?: number;
  lastMoveAt?: number;
  winner?: 'white' | 'black';
  clock?: { initial?: number; increment?: number };
  players?: { white?: LichessPlayer; black?: LichessPlayer };
  pgn?: string;
}

const LICHESS_DRAWS = new Set(['draw', 'stalemate']);
const LICHESS_VARIANTS = new Set(['standard', 'fromPosition']);
/** Standard-chess speeds, so variant games never use up the export's `max`. */
const LICHESS_PERF_TYPES = 'ultraBullet,bullet,blitz,rapid,classical,correspondence';

function lichessPlayer(player: LichessPlayer | undefined, fallback: string): ImportedPlayer {
  const username =
    player?.user?.name ??
    (player?.aiLevel !== undefined ? `Stockfish level ${player.aiLevel}` : fallback);
  return { username, ...(typeof player?.rating === 'number' ? { rating: player.rating } : {}) };
}

function lichessResult(game: LichessGame): string {
  if (game.winner === 'white') return '1-0';
  if (game.winner === 'black') return '0-1';
  if (game.status && LICHESS_DRAWS.has(game.status)) return '1/2-1/2';
  return game.pgn ? (pgnHeader(game.pgn, 'Result') ?? '*') : '*';
}

/** Normalize one Lichess game export; `null` for variants and games without a PGN. */
export function normalizeLichessGame(game: LichessGame | null): ImportedGame | null {
  if (!game || typeof game !== 'object') return null;
  if (typeof game.id !== 'string' || !game.id || typeof game.pgn !== 'string' || !game.pgn) {
    return null;
  }
  if (game.variant && !LICHESS_VARIANTS.has(game.variant)) return null;
  const clock = game.clock;
  const timeControl =
    clock?.initial !== undefined
      ? formatClock(clock.initial, clock.increment ?? 0)
      : game.speed === 'correspondence'
        ? 'Correspondence'
        : 'Unlimited';
  return {
    id: `lichess:${game.id}`,
    platform: 'lichess',
    white: lichessPlayer(game.players?.white, 'White'),
    black: lichessPlayer(game.players?.black, 'Black'),
    result: lichessResult(game),
    timeControl,
    playedAt: isoTime(game.lastMoveAt ?? game.createdAt),
    pgn: game.pgn.trim(),
    url: `https://lichess.org/${game.id}`,
  };
}

/** Parse a Lichess NDJSON game export, skipping blank lines and variant games. */
export function parseLichessNdjson(text: string): ImportedGame[] {
  const rows: unknown[] = [];
  for (const line of text.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      rows.push(JSON.parse(trimmed));
    } catch {
      continue;
    }
  }
  return normalizeRows(rows, normalizeLichessGame);
}

async function fetchLichess(context: ImportContext, limit: number): Promise<ImportedGame[]> {
  const user = encodeURIComponent(context.username);
  const url = `https://lichess.org/api/games/user/${user}?max=${limit}&pgnInJson=true&clocks=false&evals=false&perfType=${LICHESS_PERF_TYPES}`;
  const text = await withTimeout(context, async (ctx) => {
    const response = await request(ctx, url, { headers: { Accept: 'application/x-ndjson' } });
    try {
      return await response.text();
    } catch {
      throw failure(ctx, 'network');
    }
  });
  return parseLichessNdjson(text).slice(0, limit);
}

// ---- Adapter ---------------------------------------------------------------------------------

export interface GameImportAdapterOptions {
  /** Defaults to the browser's `fetch`. */
  fetch?: FetchLike;
}

/** Browser `GameImportAdapter` for the Chess.com and Lichess public APIs (no auth, CORS-enabled). */
export function createGameImportAdapter(options: GameImportAdapterOptions = {}): GameImportAdapter {
  const fetchImpl: FetchLike = options.fetch ?? ((input, init) => globalThis.fetch(input, init));
  return {
    async fetchRecentGames(
      platform,
      rawUsername,
      limit = DEFAULT_IMPORT_LIMIT,
      requestOptions: FetchRecentGamesOptions = {},
    ) {
      const username = rawUsername.trim();
      if (!USERNAME_PATTERN.test(username)) {
        throw importError('invalid-username', platform, username);
      }
      const { signal: callerSignal, timeoutMs = DEFAULT_IMPORT_TIMEOUT_MS } = requestOptions;
      if (callerSignal?.aborted) throw abortError();
      const context: ImportContext = {
        fetch: fetchImpl,
        platform,
        username,
        callerSignal,
        timeoutMs,
        cancelled: () => callerSignal?.aborted === true,
      };
      const max = Math.max(1, Math.floor(limit));
      const games =
        platform === 'chesscom'
          ? await fetchChesscom(context, max)
          : await fetchLichess(context, max);
      if (context.cancelled()) throw abortError();
      if (games.length === 0) throw importError('empty', platform, username);
      return games;
    },

    async fetchPlayerAvatar(platform, rawUsername, requestOptions: FetchRecentGamesOptions = {}) {
      if (platform !== 'chesscom') return undefined;
      const username = rawUsername.trim();
      if (!USERNAME_PATTERN.test(username)) return undefined;
      const { signal: callerSignal, timeoutMs = DEFAULT_IMPORT_TIMEOUT_MS } = requestOptions;
      if (callerSignal?.aborted) return undefined;
      const controller = new AbortController();
      const onCallerAbort = () => controller.abort();
      callerSignal?.addEventListener('abort', onCallerAbort);
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const user = encodeURIComponent(username.toLowerCase());
        const response = await fetchImpl(`https://api.chess.com/pub/player/${user}`, {
          signal: controller.signal,
        });
        if (!response.ok) return undefined;
        const body = (await response.json()) as { avatar?: unknown } | null;
        return isTrustedChesscomAvatarUrl(body?.avatar) ? body.avatar : undefined;
      } catch {
        return undefined;
      } finally {
        clearTimeout(timer);
        callerSignal?.removeEventListener('abort', onCallerAbort);
      }
    },
  };
}

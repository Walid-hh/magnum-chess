import {
  IMPORT_PLATFORM_LABELS,
  ImportError,
  PASTE_PGN_FALLBACK,
  type FetchLike,
  type GameImportAdapter,
  type ImportErrorCode,
  type ImportPlatform,
  type ImportedGame,
  type ImportedPlayer,
} from './types';

export const DEFAULT_IMPORT_LIMIT = 20;
/** Chess.com serves one archive per month; look back at most this many months. */
export const CHESSCOM_MAX_ARCHIVES = 3;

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

interface Context {
  fetch: FetchLike;
  platform: ImportPlatform;
  username: string;
}

async function request(ctx: Context, url: string, init?: RequestInit): Promise<Response> {
  let response: Response;
  try {
    response = await ctx.fetch(url, init);
  } catch {
    throw importError('network', ctx.platform, ctx.username);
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
    throw importError('unknown', ctx.platform, ctx.username, 'malformed JSON');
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
export function normalizeChesscomGame(game: ChesscomGame): ImportedGame | null {
  if (!game.pgn || (game.rules && game.rules !== 'chess')) return null;
  const url = game.url ?? '';
  const id = game.uuid ?? url.split('/').pop() ?? '';
  return {
    id: `chesscom:${id}`,
    platform: 'chesscom',
    white: chesscomPlayer(game.white, pgnHeader(game.pgn, 'White') ?? 'White'),
    black: chesscomPlayer(game.black, pgnHeader(game.pgn, 'Black') ?? 'Black'),
    result: chesscomResult(game, game.pgn),
    timeControl: chesscomTimeControl(game.time_control),
    playedAt: new Date((game.end_time ?? 0) * 1000).toISOString(),
    pgn: game.pgn,
    url,
  };
}

async function fetchChesscom(ctx: Context, limit: number): Promise<ImportedGame[]> {
  const user = encodeURIComponent(ctx.username.toLowerCase());
  const index = await request(ctx, `https://api.chess.com/pub/player/${user}/games/archives`);
  const { archives } = await readJson<{ archives?: string[] }>(ctx, index);
  const recent = (archives ?? []).slice(-CHESSCOM_MAX_ARCHIVES).reverse();
  const games: ImportedGame[] = [];
  for (const archiveUrl of recent) {
    const archive = await request(ctx, archiveUrl);
    const { games: raw } = await readJson<{ games?: ChesscomGame[] }>(ctx, archive);
    const normalized = (raw ?? [])
      .map(normalizeChesscomGame)
      .filter((game): game is ImportedGame => game !== null)
      .sort((a, b) => b.playedAt.localeCompare(a.playedAt));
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
export function normalizeLichessGame(game: LichessGame): ImportedGame | null {
  if (!game.id || !game.pgn) return null;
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
    playedAt: new Date(game.lastMoveAt ?? game.createdAt ?? 0).toISOString(),
    pgn: game.pgn.trim(),
    url: `https://lichess.org/${game.id}`,
  };
}

/** Parse a Lichess NDJSON game export, skipping blank lines and variant games. */
export function parseLichessNdjson(text: string): ImportedGame[] {
  const games: ImportedGame[] = [];
  for (const line of text.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    let parsed: LichessGame;
    try {
      parsed = JSON.parse(trimmed) as LichessGame;
    } catch {
      continue;
    }
    const game = normalizeLichessGame(parsed);
    if (game) games.push(game);
  }
  return games;
}

async function fetchLichess(ctx: Context, limit: number): Promise<ImportedGame[]> {
  const user = encodeURIComponent(ctx.username);
  const url = `https://lichess.org/api/games/user/${user}?max=${limit}&pgnInJson=true&clocks=false&evals=false`;
  const response = await request(ctx, url, { headers: { Accept: 'application/x-ndjson' } });
  let text: string;
  try {
    text = await response.text();
  } catch {
    throw importError('network', ctx.platform, ctx.username);
  }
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
    async fetchRecentGames(platform, rawUsername, limit = DEFAULT_IMPORT_LIMIT) {
      const username = rawUsername.trim();
      if (!USERNAME_PATTERN.test(username)) {
        throw importError('invalid-username', platform, username);
      }
      const ctx: Context = { fetch: fetchImpl, platform, username };
      const max = Math.max(1, Math.floor(limit));
      const games =
        platform === 'chesscom' ? await fetchChesscom(ctx, max) : await fetchLichess(ctx, max);
      if (games.length === 0) throw importError('empty', platform, username);
      return games;
    },
  };
}

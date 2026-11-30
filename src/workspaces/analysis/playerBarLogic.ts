import type { BoardOrientation, GameReviewRecord, Side } from '../../domain';
import type { ImportedGame } from '../../import';

export type CapturedPieceType = 'p' | 'n' | 'b' | 'r' | 'q';

export interface SideMaterialSummary {
  /** Opponent pieces missing from a standard starting army, grouped `p, n, b, r, q`. */
  captured: CapturedPieceType[];
  /** On-board material lead in points; 0 unless this side is ahead. */
  advantage: number;
}

export interface AnalysisPlayerInfo {
  side: Side;
  name: string;
  /** True when no player name is known and `name` is just the side. */
  isAnonymous: boolean;
  title?: string;
  rating?: string;
  avatarUrl?: string;
  monogram: string;
  monogramBg: string;
}

const PIECE_TYPES: readonly CapturedPieceType[] = ['p', 'n', 'b', 'r', 'q'];

const STARTING_COUNTS: Record<CapturedPieceType, number> = { p: 8, n: 2, b: 2, r: 2, q: 1 };

const PIECE_VALUES: Record<CapturedPieceType, number> = { p: 1, n: 3, b: 3, r: 5, q: 9 };

const MONOGRAM_BACKGROUNDS = [
  '#4d3930',
  '#444832',
  '#6b4433',
  '#5c4a2e',
  '#684247',
  '#55503f',
  '#73502f',
  '#50414a',
] as const;

type PieceCounts = Record<CapturedPieceType, number>;

/**
 * Piece counts per side from the placement field of a FEN, or `null` when it is malformed,
 * including when either side does not have exactly one king.
 */
function countPieces(fen: string): Record<Side, PieceCounts> | null {
  const ranks = (fen.trim().split(/\s+/)[0] ?? '').split('/');
  if (ranks.length !== 8) return null;

  const counts: Record<Side, PieceCounts> = {
    white: { p: 0, n: 0, b: 0, r: 0, q: 0 },
    black: { p: 0, n: 0, b: 0, r: 0, q: 0 },
  };

  let whiteKings = 0;
  let blackKings = 0;

  for (const rank of ranks) {
    let width = 0;
    for (const char of rank) {
      if (/^[1-8]$/.test(char)) {
        width += Number(char);
        continue;
      }
      if (!/^[pnbrqk]$/i.test(char)) return null;
      width += 1;
      if (char === 'K') whiteKings += 1;
      if (char === 'k') blackKings += 1;
      const type = PIECE_TYPES.find((piece) => piece === char.toLowerCase());
      if (type) counts[char === type ? 'black' : 'white'][type] += 1;
    }
    if (width !== 8) return null;
  }

  return whiteKings === 1 && blackKings === 1 ? counts : null;
}

function missingPieces(remaining: PieceCounts): CapturedPieceType[] {
  return PIECE_TYPES.flatMap((type) =>
    Array<CapturedPieceType>(Math.max(0, STARTING_COUNTS[type] - remaining[type])).fill(type),
  );
}

function materialTotal(counts: PieceCounts): number {
  return PIECE_TYPES.reduce((total, type) => total + counts[type] * PIECE_VALUES[type], 0);
}

/**
 * What each side has captured (measured against a standard starting army) and who leads on
 * material (measured from the pieces actually on the board, so promotions count).
 */
export function computeCapturedMaterial(fen: string): Record<Side, SideMaterialSummary> {
  const counts = countPieces(fen);
  if (!counts) {
    return { white: { captured: [], advantage: 0 }, black: { captured: [], advantage: 0 } };
  }

  const lead = materialTotal(counts.white) - materialTotal(counts.black);
  return {
    white: { captured: missingPieces(counts.black), advantage: Math.max(0, lead) },
    black: { captured: missingPieces(counts.white), advantage: Math.max(0, -lead) },
  };
}

/** First value that is neither blank nor the PGN `?` placeholder, trimmed. */
function firstKnown(...values: (string | undefined)[]): string | undefined {
  // Saved reviews come from IndexedDB, so a corrupt non-string value must not throw here.
  return values
    .map((value) => (typeof value === 'string' ? value.trim() : undefined))
    .find((value) => value && value !== '?');
}

/** Initials of the first and last word, e.g. `Magnus Carlsen` -> `MC`, `Alice` -> `A`. */
function monogramFor(name: string): string {
  const initials = name.split(/\s+/).flatMap((word) => word.match(/[\p{L}\p{N}]/u)?.[0] ?? []);
  const first = initials[0] ?? '?';
  const last = initials.length > 1 ? (initials[initials.length - 1] ?? '') : '';
  return (first + last).toUpperCase();
}

function monogramBackgroundFor(name: string): string {
  let hash = 0;
  for (const char of name.toLowerCase()) {
    hash = (hash * 31 + (char.codePointAt(0) ?? 0)) >>> 0;
  }
  return MONOGRAM_BACKGROUNDS[hash % MONOGRAM_BACKGROUNDS.length] ?? MONOGRAM_BACKGROUNDS[0];
}

export interface ResolveAnalysisPlayersParams {
  headers: Readonly<Record<string, string>>;
  review?: GameReviewRecord | null;
  importedGame?: ImportedGame | null;
  whiteAvatarUrl?: string;
  blackAvatarUrl?: string;
}

/** Player bar metadata for both sides from PGN headers, the imported game and the Game Review. */
export function resolveAnalysisPlayers({
  headers,
  review,
  importedGame,
  whiteAvatarUrl,
  blackAvatarUrl,
}: ResolveAnalysisPlayersParams): Record<Side, AnalysisPlayerInfo> {
  const resolve = (side: Side): AnalysisPlayerInfo => {
    const isWhite = side === 'white';
    const prefix = isWhite ? 'White' : 'Black';
    const imported = importedGame?.[side];
    const knownName = firstKnown(
      headers[prefix],
      imported?.username,
      isWhite ? review?.whitePlayer : review?.blackPlayer,
    );
    const name = knownName ?? prefix;

    return {
      side,
      name,
      isAnonymous: knownName === undefined,
      title: firstKnown(headers[`${prefix}Title`]),
      rating: firstKnown(headers[`${prefix}Elo`], imported?.rating?.toString()),
      avatarUrl: isWhite
        ? whiteAvatarUrl || review?.whiteAvatarUrl
        : blackAvatarUrl || review?.blackAvatarUrl,
      monogram: monogramFor(name),
      monogramBg: monogramBackgroundFor(name),
    };
  };

  return { white: resolve('white'), black: resolve('black') };
}

/** Whether a PGN `Site` header points at Chess.com (bare host or full URL). */
export function isChesscomSite(site?: string): boolean {
  const trimmed = site?.trim();
  if (!trimmed) return false;
  try {
    const { hostname } = new URL(trimmed.includes('://') ? trimmed : `https://${trimmed}`);
    return hostname === 'chess.com' || hostname.endsWith('.chess.com');
  } catch {
    return false;
  }
}

/** Board orientation that puts the searched player at the bottom, or `null` if they didn't play. */
export function resolveImportOrientation(
  game: ImportedGame,
  searchedUsername: string,
): BoardOrientation | null {
  const searched = searchedUsername.trim().toLowerCase();
  if (!searched) return null;
  if (game.white.username.toLowerCase() === searched) return 'white';
  if (game.black.username.toLowerCase() === searched) return 'black';
  return null;
}

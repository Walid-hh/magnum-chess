import { Chess } from 'chess.js';
import {
  formatMoveSequence,
  getMainLine,
  parsePgn,
  uciLineToSan,
  type GameTree,
} from '../analysis';
import {
  isTrustedChesscomAvatarUrl,
  STARTING_FEN,
  type EvaluatedMove,
  type GameReviewRecord,
  type GameSource,
} from '../domain';
import {
  createAbortError,
  EngineWorkerPool,
  type EngineAdapter,
  type EngineScore,
} from '../engine';
import type { StorageRepository } from '../storage';
import {
  classifyMove,
  sideAccuracy,
  sideOfPly,
  type AccuracyMove,
  type PreviousPly,
} from './classify';
import { identifyOpening, isBookPosition } from './ecoBook';

/** Search depth per position: fast full-game review (spec: depth 14–16). */
export const GAME_REVIEW_DEPTH = 14;

export interface GameReviewProgress {
  completedPlies: number;
  totalPlies: number;
}

export interface RunGameReviewOptions {
  /** Creates one engine per pool worker. Defaults to single-threaded Stockfish WASM. */
  engineFactory?: () => EngineAdapter | null;
  /** Number of pool workers (clamped to 2–4). Defaults to the device's core count. */
  poolSize?: number;
  depth?: number;
  /**
   * When given, the completed Game Review is saved here. Nothing stays saved on cancel or error,
   * even when the cancel arrives while the save is in flight.
   */
  storage?: StorageRepository;
  /**
   * Called when saving the completed Game Review fails. The computed review is still returned,
   * so a storage failure never discards the analysis.
   */
  onSaveError?: (error: unknown) => void;
  signal?: AbortSignal;
  onProgress?: (progress: GameReviewProgress) => void;
  /** Record id; defaults to a fresh unique id. */
  id?: string;
  source?: GameSource;
  /** Public Chess.com avatars to save with the record; untrusted URLs are dropped. */
  whiteAvatarUrl?: string;
  blackAvatarUrl?: string;
  now?: () => Date;
}

interface PositionEval {
  score: EngineScore;
  bestUci?: string;
}

/**
 * Engine-free score for finished games: checkmate (`mate 0`) or a drawn terminal position.
 * `null` for a game still in progress or an unreadable FEN.
 */
export function terminalScore(fen: string): EngineScore | null {
  try {
    const chess = new Chess(fen);
    if (chess.isCheckmate()) return { type: 'mate', value: 0 };
    if (chess.isStalemate() || chess.isInsufficientMaterial()) return { type: 'cp', value: 0 };
    return null;
  } catch {
    return null;
  }
}

/** Serialize a game tree's main line (headers included) as PGN. */
export function mainLineToPgn(tree: GameTree): string {
  const line = getMainLine(tree);
  const rootFen = line[0]?.fen ?? STARTING_FEN;
  const headers: Record<string, string> = { ...tree.headers };
  if (rootFen !== STARTING_FEN) {
    headers.SetUp = '1';
    headers.FEN = rootFen;
  }
  const result = headers.Result ?? '*';
  const sans = line.slice(1).flatMap((node) => (node.move ? [node.move.san] : []));
  const tags = Object.entries(headers).map(
    ([key, value]) =>
      `[${key} "${value
        .replace(/[\r\n]+/g, ' ')
        .replace(/\\/g, '\\\\')
        .replace(/"/g, '\\"')}"]`,
  );
  const movetext = [formatMoveSequence(rootFen, sans), result].filter(Boolean).join(' ');
  return tags.length > 0 ? `${tags.join('\n')}\n\n${movetext}` : movetext;
}

function createReviewId(): string {
  const random =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : Math.random().toString(36).slice(2);
  return `review-${random}`;
}

function reviewTitle(headers: Readonly<Record<string, string>>, opening?: string): string {
  const { White: white, Black: black } = headers;
  if (white && black) return `${white} vs ${black}`;
  return opening ? `Game Review: ${opening}` : 'Game Review';
}

/**
 * Save a completed Game Review, leaving nothing saved when `signal` aborts before the save has
 * settled. Throws an `AbortError` on cancel; other save failures go to `onSaveError`.
 */
async function saveUnlessCancelled(
  record: GameReviewRecord,
  storage: StorageRepository,
  { id, signal, onSaveError }: RunGameReviewOptions,
): Promise<void> {
  // A caller-chosen id may already hold a Game Review that a cancel has to leave in place.
  const previous = id ? await storage.getGameReview(id).catch(() => null) : null;
  if (signal?.aborted) throw createAbortError();
  try {
    await storage.saveGameReview(record, { signal });
  } catch (error) {
    if (signal?.aborted) throw createAbortError();
    onSaveError?.(error);
    return;
  }
  if (!signal?.aborted) return;
  // The storage still wrote the record after the cancel, so undo it.
  try {
    if (previous) await storage.saveGameReview(previous);
    else await storage.deleteGameReview(record.id);
  } catch {
    // Storage is failing; the run is still reported as cancelled.
  }
  throw createAbortError();
}

/**
 * Run a full-game Game Review: evaluate every position of the PGN's main line in parallel over a
 * bounded engine pool, assign a Move Classification to every ply, compute White/Black accuracy,
 * and (when `storage` is given) persist the resulting GameReviewRecord.
 *
 * Rejects with an `AbortError` when `signal` aborts; the pool's workers are always disposed.
 */
export async function runGameReview(
  pgn: string,
  options: RunGameReviewOptions = {},
): Promise<GameReviewRecord> {
  const parsed = parsePgn(pgn);
  if (!parsed.ok) throw new Error(parsed.error);
  const tree = parsed.value;
  const line = getMainLine(tree);
  const fens = line.map((node) => node.fen);
  const plies = line.slice(1);
  if (plies.length === 0) throw new Error('The game has no moves to review.');

  const depth = options.depth ?? GAME_REVIEW_DEPTH;
  const totalPlies = plies.length;
  const totalPositions = fens.length;
  options.onProgress?.({ completedPlies: 0, totalPlies });

  const pool = new EngineWorkerPool({
    engineFactory: options.engineFactory,
    size: options.poolSize,
  });
  let evals: PositionEval[];
  try {
    evals = await pool.map(
      fens,
      async (engine, fen): Promise<PositionEval> => {
        const terminal = terminalScore(fen);
        if (terminal) return { score: terminal };
        const lines = await engine.analyze(fen, { depth, multiPv: 1 });
        const top = lines[0];
        return top ? { score: top.score, bestUci: top.pv[0] } : { score: { type: 'cp', value: 0 } };
      },
      {
        signal: options.signal,
        onItemDone: (completed) =>
          options.onProgress?.({
            completedPlies: Math.floor((completed * totalPlies) / totalPositions),
            totalPlies,
          }),
      },
    );
  } finally {
    pool.dispose();
  }

  const moves: EvaluatedMove[] = [];
  const accuracyInputs: AccuracyMove[] = [];
  let inBook = true;
  let previous: PreviousPly | undefined;

  plies.forEach((node, index) => {
    const move = node.move;
    const before = evals[index] as PositionEval;
    const after = evals[index + 1] as PositionEval;
    const fenBefore = fens[index] as string;
    if (!move) return;

    inBook = inBook && isBookPosition(node.fen);
    const classified = classifyMove(
      {
        fenBefore,
        fenAfter: node.fen,
        uci: move.uci,
        bestScore: before.score,
        bestUci: before.bestUci,
        scoreAfter: after.score,
      },
      { isBook: inBook, previous },
    );

    const bestSan = before.bestUci ? uciLineToSan(fenBefore, [before.bestUci])[0]?.san : undefined;

    moves.push({
      ply: node.ply,
      san: move.san,
      uci: move.uci,
      fen: node.fen,
      classification: classified.classification,
      evalCp: after.score.type === 'cp' ? after.score.value : null,
      // `mate 0` means the side to move in `fen` is checkmated.
      mateIn: after.score.type === 'mate' ? after.score.value : null,
      ...(before.bestUci ? { bestMoveUci: before.bestUci } : {}),
      ...(bestSan ? { bestMoveSan: bestSan } : {}),
      cpLoss: classified.cpLoss,
    });
    accuracyInputs.push({ ...classified, side: sideOfPly(node.ply) });
    previous = { fenBefore, uci: move.uci, classification: classified.classification };
  });

  const opening = identifyOpening(fens);
  const timestamp = (options.now?.() ?? new Date()).toISOString();
  const { White: whitePlayer, Black: blackPlayer, Result: result } = tree.headers;
  const { whiteAvatarUrl, blackAvatarUrl } = options;
  const record: GameReviewRecord = {
    id: options.id ?? createReviewId(),
    title: reviewTitle(tree.headers, opening?.name),
    pgn,
    createdAt: timestamp,
    updatedAt: timestamp,
    ...(whitePlayer ? { whitePlayer } : {}),
    ...(blackPlayer ? { blackPlayer } : {}),
    ...(isTrustedChesscomAvatarUrl(whiteAvatarUrl) ? { whiteAvatarUrl } : {}),
    ...(isTrustedChesscomAvatarUrl(blackAvatarUrl) ? { blackAvatarUrl } : {}),
    ...(result ? { result } : {}),
    ...(options.source ? { source: options.source } : {}),
    ...(opening ? { opening: `${opening.eco} ${opening.name}` } : {}),
    whiteAccuracy: sideAccuracy(accuracyInputs, 'white'),
    blackAccuracy: sideAccuracy(accuracyInputs, 'black'),
    moves,
    retryCompletedPlies: [],
  };

  options.onProgress?.({ completedPlies: totalPlies, totalPlies });
  if (options.signal?.aborted) throw createAbortError();
  if (options.storage) await saveUnlessCancelled(record, options.storage, options);
  return record;
}

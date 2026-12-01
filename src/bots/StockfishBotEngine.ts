import { Chess } from 'chess.js';
import {
  createStockfishEngine,
  sideToMoveFromFen,
  type EngineAdapter,
  type EngineLine,
  type UciOptionValue,
} from '../engine';
import type { BotEngine, BotProfile, StockfishBotSettings } from './types';

/** Full-strength settings used for the player's move hints. */
const HINT_DEPTH = 14;
const MATE_SCORE = 100_000;

export interface StockfishBotEngineOptions {
  /** Random source in [0, 1) used for the Bot's move noise. Defaults to `Math.random`. */
  random?: () => number;
}

/** UCI options that make Stockfish play at a Bot's strength. Every call sets all three so a previous Bot's settings never leak. */
export function botUciOptions(settings: StockfishBotSettings): Record<string, UciOptionValue> {
  return {
    UCI_LimitStrength: settings.elo !== undefined,
    ...(settings.elo !== undefined ? { UCI_Elo: settings.elo } : {}),
    'Skill Level': settings.skillLevel,
  };
}

function isLegalUci(fen: string, uci: string): boolean {
  try {
    new Chess(fen).move({
      from: uci.slice(0, 2),
      to: uci.slice(2, 4),
      ...(uci.length > 4 ? { promotion: uci[4] } : {}),
    });
    return true;
  } catch {
    return false;
  }
}

/** A line's score from the side to move's point of view, with mates outranking any centipawn score. */
function moverScore(line: EngineLine, mover: 'w' | 'b'): number {
  const sign = mover === 'w' ? 1 : -1;
  const value = sign * line.score.value;
  if (line.score.type === 'cp') return value;
  // Faster mates score higher; being mated sooner scores lower.
  return value > 0 ? MATE_SCORE - value : -MATE_SCORE - value;
}

/**
 * Pick the Bot's move from MultiPV lines, counting each first move once at its deepest line. Usually
 * a move within `noiseCp` of the best at the greatest depth; with `blunderChance` any move at that
 * depth, or any candidate when the best is the only move searched that deep. A stale shallower score
 * never outranks the best. Lines whose first move is illegal for `fen` are ignored.
 */
export function pickBotMove(
  fen: string,
  lines: readonly EngineLine[],
  settings: StockfishBotSettings,
  random: () => number,
): string | null {
  const mover = sideToMoveFromFen(fen);
  const playable = lines
    .filter((line) => line.pv[0] && isLegalUci(fen, line.pv[0]))
    .map((line) => ({
      uci: line.pv[0] as string,
      depth: line.depth,
      score: moverScore(line, mover),
    }))
    .sort((a, b) => b.depth - a.depth || b.score - a.score);
  const best = playable[0];
  if (!best) return null;
  // Sorted deepest and best first, so the first entry per move is the one to keep.
  const candidates = playable.filter(
    (line, index) => playable.findIndex((other) => other.uci === line.uci) === index,
  );
  const deepest = candidates.filter((line) => line.depth === best.depth);

  let pool: typeof candidates;
  if (random() < settings.blunderChance) {
    pool = deepest.length > 1 ? deepest : candidates;
  } else {
    pool = deepest.filter((line) => best.score - line.score <= settings.noiseCp);
  }
  const index = Math.min(pool.length - 1, Math.floor(random() * pool.length));
  return pool[index]?.uci ?? best.uci;
}

/** BotEngine backed by a Stockfish EngineAdapter, weakened per Bot profile. */
export class StockfishBotEngine implements BotEngine {
  private readonly engine: EngineAdapter | null;
  private readonly random: () => number;

  constructor(
    engine: EngineAdapter | null = createStockfishEngine(),
    options: StockfishBotEngineOptions = {},
  ) {
    this.engine = engine;
    this.random = options.random ?? Math.random;
  }

  get available(): boolean {
    return this.engine !== null;
  }

  async chooseMove(fen: string, bot: BotProfile): Promise<string | null> {
    if (!this.engine) return null;
    const settings = bot.stockfish;
    const lines = await this.engine.analyze(fen, {
      depth: settings.depth,
      movetime: settings.movetime,
      multiPv: settings.multiPv,
      uciOptions: botUciOptions(settings),
    });
    return pickBotMove(fen, lines, settings, this.random);
  }

  async suggestMove(fen: string): Promise<string | null> {
    if (!this.engine) return null;
    const lines = await this.engine.analyze(fen, {
      depth: HINT_DEPTH,
      multiPv: 1,
      uciOptions: { UCI_LimitStrength: false, 'Skill Level': 20 },
    });
    const uci = lines[0]?.pv[0];
    return uci && isLegalUci(fen, uci) ? uci : null;
  }

  stop(): void {
    this.engine?.stop();
  }

  dispose(): void {
    this.engine?.dispose();
  }
}

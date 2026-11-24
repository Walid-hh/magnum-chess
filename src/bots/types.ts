import type { SkillLevel } from '../domain';

/** How a Stockfish-powered Bot is weakened (or not) to play at its advertised rating. */
export interface StockfishBotSettings {
  /** UCI `Skill Level`, 0 (weakest) to 20 (full strength). */
  skillLevel: number;
  /**
   * UCI `UCI_Elo`. When set, `UCI_LimitStrength` is switched on. Stockfish only accepts
   * 1320–3190, so Bots rated below that leave it unset and rely on Skill Level and noise instead.
   */
  elo?: number;
  /** Search depth cap. */
  depth: number;
  /** Search time cap in milliseconds. */
  movetime: number;
  /** Number of candidate lines the Bot looks at before picking a move (UCI `MultiPV`). */
  multiPv: number;
  /** A candidate line is playable when it loses at most this many centipawns versus the best line. */
  noiseCp: number;
  /** Chance (0–1) of ignoring `noiseCp` and picking any candidate line: a human-like slip. */
  blunderChance: number;
}

/** A named sparring opponent. */
export interface BotProfile {
  id: string;
  name: string;
  /** Approximate Elo the Bot plays at. */
  rating: number;
  skillLevel: SkillLevel;
  /** One-line playing-style summary. */
  tagline: string;
  /** Longer description of how the Bot plays. */
  description: string;
  stockfish: StockfishBotSettings;
}

/**
 * Seam between Bot sessions and whatever produces a Bot's moves. Stockfish implements it today;
 * neural engines (e.g. Maia) can implement it later without touching session or UI code.
 */
export interface BotEngine {
  /** Pick the Bot's move for `fen` in UCI notation, or null when it has none (game over or engine failure). */
  chooseMove(fen: string, bot: BotProfile): Promise<string | null>;
  /** Suggest a strong move for the player, when the engine can (move hints). */
  suggestMove?(fen: string): Promise<string | null>;
  /** Cut the running search short (the Bot's turn was abandoned). */
  stop?(): void;
  /** Release the engine. */
  dispose(): void;
}

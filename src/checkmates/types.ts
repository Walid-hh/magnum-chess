import type { Key } from 'chessground/types';
import type { BoardArrow, BoardSquareHighlight, Side, SkillLevel } from '../domain';
import type { GameResult, ModelGameMove } from '../openings/types';

export const CHECKMATE_CATEGORIES = [
  'back-rank-and-corner',
  'piece-coordination',
  'king-attack-and-sacrificial',
  'opening-traps',
] as const;

export type CheckmateCategory = (typeof CHECKMATE_CATEGORIES)[number];

export const CHECKMATE_CATEGORY_LABELS: Record<CheckmateCategory, string> = {
  'back-rank-and-corner': 'Back-Rank & Corner',
  'piece-coordination': 'Piece Coordination',
  'king-attack-and-sacrificial': 'King-Attack & Sacrificial',
  'opening-traps': 'Opening Traps',
};

/** One annotated move of a Checkmate Pattern's Learn Mode walkthrough. */
export interface CheckmateMoveStep {
  san: string;
  /** Concise headline for the move. */
  explanation: string;
  /** Longer note expanding on the headline. */
  details?: string;
  arrows?: BoardArrow[];
  highlights?: BoardSquareHighlight[];
}

/** The mating position of a Checkmate Pattern, shown as a static mini-board in the Catalog. */
export interface CheckmateThumbnail {
  fen: string;
  lastMove: [Key, Key];
  caption: string;
}

/** The annotated setup-to-checkmate sequence stepped through in Learn Mode. */
export interface CheckmateWalkthrough {
  /** Defaults to the initial chess position. */
  startFen?: string;
  summary: string;
  moves: CheckmateMoveStep[];
}

export interface CheckmateExplanation {
  howItWorks: string;
  whyItWorks: string;
  /** How to defend against the pattern and spot it early. */
  defense: string;
  keySquares?: string[];
  checklist?: string[];
}

/** A notable game demonstrating the mating mechanism in practice. */
export interface CheckmateModelGame {
  title: string;
  white: string;
  black: string;
  /** `null` only for a composed (non-historical) instructive game. */
  year: number | null;
  event: string;
  result: GameResult;
  summary: string;
  /** Defaults to the initial chess position. */
  startFen?: string;
  moves: ModelGameMove[];
}

/** One playable Drill Mode position. */
export interface CheckmateDrillExercise {
  id: string;
  title: string;
  startFen: string;
  /** The mating side, which is on move in `startFen`. */
  side: Side;
  /** SAN moves alternating player and opponent, ending with the player's checkmate. */
  solution: string[];
  /** Hint Ladder cues for the first move of the solution. */
  hints: { concept: string; piece: string; move: string };
}

/** A named, recurring checkmate geometry and mechanism. */
export interface CheckmatePattern {
  id: string;
  name: string;
  category: CheckmateCategory;
  skillLevel: SkillLevel;
  tagline: string;
  /** Pieces that take part in the mating net. */
  matingPieces: string[];
  /** The side delivering checkmate in the walkthrough. */
  side: Side;
  thumbnail: CheckmateThumbnail;
  walkthrough: CheckmateWalkthrough;
  explanation: CheckmateExplanation;
  modelGame?: CheckmateModelGame;
  drill: CheckmateDrillExercise[];
}

import type { BoardArrow, BoardSquareHighlight, Side, SkillLevel } from '../domain';

/** One move of a Line: the SAN plus the purpose behind it and optional board annotations. */
export interface OpeningMoveStep {
  san: string;
  explanation: string;
  arrows?: BoardArrow[];
  highlights?: BoardSquareHighlight[];
}

/** One annotated move of a Model Game. Not every move carries a comment. */
export interface ModelGameMove {
  san: string;
  comment?: string;
  arrows?: BoardArrow[];
  highlights?: BoardSquareHighlight[];
}

/** A specific move sequence (mainline or variation) inside an Opening Course. */
export interface OpeningLine {
  id: string;
  name: string;
  summary: string;
  moves: OpeningMoveStep[];
}

/** The overarching strategic ideas, pawn structures and middlegame goals of an Opening Course. */
export interface OpeningPlan {
  summary: string;
  strategicGoals: string[];
  pawnStructure: string;
  keyIdeas: string[];
}

export type GameResult = '1-0' | '0-1' | '1/2-1/2';

/** A notable game demonstrating the Opening Course's Plan in practice. */
export interface ModelGame {
  title: string;
  white: string;
  black: string;
  /** `null` only for a composed (non-historical) instructive game. */
  year: number | null;
  event: string;
  result: GameResult;
  summary: string;
  moves: ModelGameMove[];
}

/** A structured curriculum for one opening. */
export interface OpeningCourse {
  id: string;
  name: string;
  side: Side;
  skillLevel: SkillLevel;
  eco: string;
  tagline: string;
  plan: OpeningPlan;
  lines: OpeningLine[];
  modelGame: ModelGame;
}

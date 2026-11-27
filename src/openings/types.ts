import type { Key } from 'chessground/types';
import type { BoardArrow, BoardSquareHighlight, Side, SkillLevel } from '../domain';

/** A selective tag marking a pivotal move of a Line in Learn Mode. */
export type MoveBadge =
  'key-idea' | 'pawn-break' | 'typical-trap' | 'critical-defense' | 'turning-point';

/** One move of a Line: the SAN plus the purpose behind it and optional board annotations. */
export interface OpeningMoveStep {
  san: string;
  /** Concise headline; the only note shown in Drill Mode. */
  explanation: string;
  /** Longer Learn Mode note expanding on the headline. */
  details?: string;
  /** Why a natural-looking alternative is worse. */
  whyNot?: string;
  badge?: MoveBadge;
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
  piecePlacement?: string[];
  opponentCounterplay?: string[];
  commonMistakes?: string[];
}

/** The defining position of an Opening Course, shown as a static mini-board in the Opening Catalog. */
export interface OpeningThumbnail {
  fen: string;
  lastMove: [Key, Key];
  /** Numbered move sequence reaching the position, e.g. `1.e4 e5 2.Nf3`. */
  caption: string;
}

/** Where an opening came from, who shaped it, and its place in modern play. */
export interface OpeningHistory {
  origin: string;
  eraAndMasters: string;
  modernRole: string;
}

/** One Opening Move Quiz question: why was the move at `ply` (1-based) of a Line played? */
export interface OpeningQuizQuestion {
  id: string;
  lineId: string;
  ply: number;
  prompt: string;
  correctAnswer: string;
  /** Exactly three plausible wrong answers. */
  distractors: string[];
  explanation: string;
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
  thumbnail?: OpeningThumbnail;
  history?: OpeningHistory;
  quiz?: OpeningQuizQuestion[];
}

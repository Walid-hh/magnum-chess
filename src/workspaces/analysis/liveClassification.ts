/**
 * Move Classification for moves explored live in Analysis. It reuses evaluations the workspace
 * already has (the active Game Review and settled live searches) and never starts a search.
 */
import {
  getMainLine,
  getPath,
  type AnalysisState,
  type GameTree,
  type MoveNode,
} from '../../analysis';
import {
  STARTING_FEN,
  type EvaluatedMove,
  type GameReviewRecord,
  type MoveClassification,
} from '../../domain';
import type { EngineLine, EngineScore } from '../../engine';
import { classifyMove, isBookPosition, terminalScore, type PreviousPly } from '../../review';

/** Shallower scores swing too much to label a move, unless the search has already finished. */
export const LIVE_CLASSIFICATION_MIN_DEPTH = 16;

/** What is known about a position: its score (White's perspective) and the engine's best move. */
export interface CachedPositionEval {
  score: EngineScore;
  bestUci?: string;
}

/**
 * Pair the reviewed moves with the main-line nodes they belong to. Stops at the first node whose
 * move differs from the review, so a review never labels a different game.
 */
export function reviewedNodes(
  state: AnalysisState,
  review: GameReviewRecord | null,
): Map<string, EvaluatedMove> {
  const result = new Map<string, EvaluatedMove>();
  if (!review) return result;
  const line = getMainLine(state.tree).slice(1);
  for (let i = 0; i < line.length && i < review.moves.length; i++) {
    const node = line[i];
    const move = review.moves[i];
    if (!node || !move || node.move?.uci !== move.uci || node.ply !== move.ply) break;
    result.set(node.id, move);
  }
  return result;
}

/** The Game Review's score for the position after a reviewed move, if the record holds one. */
export function reviewedScore(move: EvaluatedMove): EngineScore | null {
  if (typeof move.mateIn === 'number') return { type: 'mate', value: move.mateIn };
  if (typeof move.evalCp === 'number') return { type: 'cp', value: move.evalCp };
  return null;
}

/**
 * Position evaluations a Game Review already holds, keyed by node id. The root has no score in a
 * review, so it stays unknown until a live search provides one.
 */
export function seedReviewedEvals(
  state: AnalysisState,
  review: GameReviewRecord | null,
): Map<string, CachedPositionEval> {
  const evals = new Map<string, CachedPositionEval>();
  // `reviewedNodes` is a prefix of the main line, so its order matches `review.moves`.
  [...reviewedNodes(state, review)].forEach(([nodeId, move], index) => {
    const score = reviewedScore(move);
    if (!score) return;
    // The best move in this position is recorded on the move that was played from it.
    const bestUci = review?.moves[index + 1]?.bestMoveUci;
    evals.set(nodeId, { score, ...(bestUci ? { bestUci } : {}) });
  });
  return evals;
}

/**
 * The evaluation a live search of `fen` has settled on: deep enough, finished early, or finished
 * with no lines because the game is over. `null` while it is still too shallow to use.
 */
export function settledPositionEval(
  fen: string,
  lines: readonly EngineLine[],
  done: boolean,
): CachedPositionEval | null {
  const top = lines[0];
  if (top) {
    if (top.depth < LIVE_CLASSIFICATION_MIN_DEPTH && !done) return null;
    const bestUci = top.pv[0];
    return { score: top.score, ...(bestUci ? { bestUci } : {}) };
  }
  const score = done ? terminalScore(fen) : null;
  return score ? { score } : null;
}

function placement(fen: string): string {
  return fen.trim().split(/\s+/)[0] ?? '';
}

/** True when every move from the standard starting position to `nodeId` stays in the opening book. */
export function isUnbrokenBookPath(tree: GameTree, nodeId: string): boolean {
  const [root, ...moves] = getPath(tree, nodeId);
  return (
    root !== undefined &&
    placement(root.fen) === placement(STARTING_FEN) &&
    moves.length > 0 &&
    moves.every((node) => isBookPosition(node.fen))
  );
}

/** Classify the non-book move leading from `parent` to `node`. */
export function classifyLiveMove(
  parent: MoveNode,
  node: MoveNode & { move: NonNullable<MoveNode['move']> },
  before: CachedPositionEval,
  scoreAfter: EngineScore,
  previous?: PreviousPly,
): MoveClassification {
  return classifyMove(
    {
      fenBefore: parent.fen,
      fenAfter: node.fen,
      uci: node.move.uci,
      bestScore: before.score,
      bestUci: before.bestUci,
      scoreAfter,
    },
    { isBook: false, previous },
  ).classification;
}

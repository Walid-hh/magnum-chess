import { Chess, type Square } from 'chess.js';
import type { Key } from 'chessground/types';
import { STARTING_FEN, type PromotionPiece } from '../domain';

export interface TreeMove {
  san: string;
  uci: string;
  from: Key;
  to: Key;
  promotion?: PromotionPiece;
}

/** A position in the game tree. The root has no move; every other node is reached by `move` from its parent. */
export interface MoveNode {
  id: string;
  parentId: string | null;
  /** Child node ids. `children[0]` is the main continuation; the rest are side variations. */
  children: string[];
  /** Half-moves since the game's first move (honours a FEN's fullmove number and side to move). */
  ply: number;
  fen: string;
  move: TreeMove | null;
  comment?: string;
  nags?: number[];
}

export interface GameTree {
  rootId: string;
  nodes: Readonly<Record<string, MoveNode>>;
  headers: Readonly<Record<string, string>>;
  nextId: number;
}

/** Game tree plus the node currently shown on the board. */
export interface AnalysisState {
  tree: GameTree;
  currentId: string;
}

export type MoveInput = string | { from: string; to: string; promotion?: PromotionPiece };

export type NavigationTarget = 'prev' | 'next' | 'start' | 'end';

export const ROOT_ID = 'root';

export function plyFromFen(fen: string): number {
  const fields = fen.trim().split(/\s+/);
  const fullmove = Math.max(1, Number.parseInt(fields[5] ?? '1', 10) || 1);
  return (fullmove - 1) * 2 + (fields[1] === 'b' ? 1 : 0);
}

/** Create a tree holding only the root position. The FEN must already be valid. */
export function createGameTree(
  fen: string = STARTING_FEN,
  headers: Record<string, string> = {},
): GameTree {
  const root: MoveNode = {
    id: ROOT_ID,
    parentId: null,
    children: [],
    ply: plyFromFen(fen),
    fen,
    move: null,
  };
  return { rootId: ROOT_ID, nodes: { [ROOT_ID]: root }, headers, nextId: 1 };
}

export function createAnalysisState(
  fen: string = STARTING_FEN,
  headers: Record<string, string> = {},
): AnalysisState {
  const tree = createGameTree(fen, headers);
  return { tree, currentId: tree.rootId };
}

/** Apply a move (SAN string or from/to) to a FEN with chess.js. Returns null when illegal or null. */
export function resolveMove(fen: string, input: MoveInput): { move: TreeMove; fen: string } | null {
  try {
    const chess = new Chess(fen);
    const played =
      typeof input === 'string'
        ? chess.move(input, { strict: false })
        : chess.move({
            from: input.from as Square,
            to: input.to as Square,
            ...(input.promotion ? { promotion: input.promotion } : {}),
          });
    // chess.js accepts the PGN null move `--` and reports it as a piece staying on its square.
    if (played.from === played.to) {
      return null;
    }
    const promotion = played.promotion as PromotionPiece | undefined;
    return {
      move: {
        san: played.san,
        uci: `${played.from}${played.to}${promotion ?? ''}`,
        from: played.from as Key,
        to: played.to as Key,
        ...(promotion ? { promotion } : {}),
      },
      fen: chess.fen(),
    };
  } catch {
    return null;
  }
}

/**
 * Add a move after `parentId`. If the parent already has a child with the same move, that node
 * is reused. Otherwise the move becomes the main continuation when the parent has none, or a
 * new side variation when it does. Returns null for an illegal move.
 */
export function addMove(
  tree: GameTree,
  parentId: string,
  input: MoveInput,
): { tree: GameTree; nodeId: string } | null {
  const parent = tree.nodes[parentId];
  if (!parent) {
    return null;
  }
  const resolved = resolveMove(parent.fen, input);
  if (!resolved) {
    return null;
  }

  const existing = parent.children.find((id) => tree.nodes[id]?.move?.uci === resolved.move.uci);
  if (existing) {
    return { tree, nodeId: existing };
  }

  const nodeId = `n${tree.nextId}`;
  const node: MoveNode = {
    id: nodeId,
    parentId,
    children: [],
    ply: parent.ply + 1,
    fen: resolved.fen,
    move: resolved.move,
  };
  return {
    nodeId,
    tree: {
      ...tree,
      nextId: tree.nextId + 1,
      nodes: {
        ...tree.nodes,
        [parentId]: { ...parent, children: [...parent.children, nodeId] },
        [nodeId]: node,
      },
    },
  };
}

/** Play a move from the current node and move there. Returns null for an illegal move. */
export function playMove(state: AnalysisState, input: MoveInput): AnalysisState | null {
  const result = addMove(state.tree, state.currentId, input);
  if (!result) {
    return null;
  }
  return { tree: result.tree, currentId: result.nodeId };
}

export function getCurrentNode(state: AnalysisState): MoveNode {
  const node = state.tree.nodes[state.currentId] ?? state.tree.nodes[state.tree.rootId];
  if (!node) {
    throw new Error('Game tree has no root node');
  }
  return node;
}

/** Nodes from the root down to `nodeId`, inclusive. */
export function getPath(tree: GameTree, nodeId: string): MoveNode[] {
  const path: MoveNode[] = [];
  let cursor: MoveNode | undefined = tree.nodes[nodeId];
  while (cursor) {
    path.push(cursor);
    cursor = cursor.parentId ? tree.nodes[cursor.parentId] : undefined;
  }
  return path.reverse();
}

/** Follow main continuations from `fromId` (default root) to the end, inclusive of the start node. */
export function getMainLine(tree: GameTree, fromId: string = tree.rootId): MoveNode[] {
  const line: MoveNode[] = [];
  let cursor: MoveNode | undefined = tree.nodes[fromId];
  while (cursor) {
    line.push(cursor);
    const next: string | undefined = cursor.children[0];
    cursor = next ? tree.nodes[next] : undefined;
  }
  return line;
}

/** True when every step from the root to `nodeId` follows a main continuation. */
export function isOnMainLine(tree: GameTree, nodeId: string): boolean {
  return getMainLineAnchor(tree, nodeId) === nodeId;
}

/** The deepest main-line node on the path to `nodeId`: the point where a side variation branches off. */
export function getMainLineAnchor(tree: GameTree, nodeId: string): string {
  const path = getPath(tree, nodeId);
  let anchor = tree.rootId;
  for (let i = 1; i < path.length; i++) {
    const parent = path[i - 1];
    const node = path[i];
    if (!parent || !node || parent.children[0] !== node.id) {
      break;
    }
    anchor = node.id;
  }
  return anchor;
}

export function goToNode(state: AnalysisState, nodeId: string): AnalysisState {
  return state.tree.nodes[nodeId] ? { ...state, currentId: nodeId } : state;
}

/**
 * Step through the tree. `prev`/`next` move one ply along the current line (`next` follows the
 * main continuation of the current node), `start` jumps to the root, and `end` follows main
 * continuations to the last move of the current line.
 */
export function navigate(state: AnalysisState, target: NavigationTarget): AnalysisState {
  const node = getCurrentNode(state);
  switch (target) {
    case 'prev':
      return node.parentId ? { ...state, currentId: node.parentId } : state;
    case 'next': {
      const next = node.children[0];
      return next ? { ...state, currentId: next } : state;
    }
    case 'start':
      return { ...state, currentId: state.tree.rootId };
    case 'end': {
      const line = getMainLine(state.tree, node.id);
      const last = line[line.length - 1];
      return last ? { ...state, currentId: last.id } : state;
    }
  }
}

/** Leave a side variation and return to the main-line position it branched from. */
export function returnToMainLine(state: AnalysisState): AnalysisState {
  return { ...state, currentId: getMainLineAnchor(state.tree, state.currentId) };
}

/** Move-number prefix for the move that leads to a node at `ply`: `5.` for White, `5...` for Black. */
export function moveNumberLabel(ply: number): string {
  const moverPly = ply - 1;
  const number = Math.floor(moverPly / 2) + 1;
  return moverPly % 2 === 0 ? `${number}.` : `${number}...`;
}

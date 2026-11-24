import type { ReactNode } from 'react';
import { moveNumberLabel, type GameTree, type MoveNode } from '../../analysis';
import type { MoveClassification } from '../../domain';
import { ClassificationBadge } from './ClassificationBadge';

export interface MoveTreeProps {
  tree: GameTree;
  currentId: string;
  onSelect: (nodeId: string) => void;
  /** Move Classification per node id, from the active Game Review. */
  classifications?: Readonly<Record<string, MoveClassification>>;
}

/**
 * Move list with the main line inline and side variations shown as indented, parenthesised
 * blocks right after the move they replace (nested variations nest further).
 */
export function MoveTree({ tree, currentId, onSelect, classifications }: MoveTreeProps) {
  const moveButton = (node: MoveNode, showNumber: boolean, inVariation: boolean): ReactNode => {
    if (!node.move) return null;
    const isWhiteMove = (node.ply - 1) % 2 === 0;
    const number = showNumber || isWhiteMove ? moveNumberLabel(node.ply) : null;
    const isCurrent = node.id === currentId;
    const classification = classifications?.[node.id];
    return (
      <span key={node.id} className="move-tree-item">
        <button
          type="button"
          className="move-tree-move"
          data-variation={inVariation ? 'true' : 'false'}
          aria-current={isCurrent ? 'step' : undefined}
          onClick={() => onSelect(node.id)}
        >
          {number && <span className="move-tree-number">{number}</span>}
          {node.move.san}
        </button>
        {classification && <ClassificationBadge classification={classification} />}
        {node.comment && <span className="move-tree-comment">{node.comment}</span>}
      </span>
    );
  };

  /**
   * Render the continuation after `parentId`: main move, its alternatives, then the rest of the
   * line. The line itself is walked in a loop; only side variations recurse, so a long game never
   * grows the call stack.
   */
  const renderContinuation = (
    parentId: string,
    forceNumber: boolean,
    inVariation: boolean,
  ): ReactNode[] => {
    const out: ReactNode[] = [];
    let currentParentId: string | undefined = parentId;
    let showNumber = forceNumber;
    while (currentParentId) {
      const parent: MoveNode | undefined = tree.nodes[currentParentId];
      const [mainId, ...variationIds]: string[] = parent?.children ?? [];
      const main: MoveNode | undefined = mainId ? tree.nodes[mainId] : undefined;
      if (!main) break;

      out.push(moveButton(main, showNumber, inVariation));
      for (const variationId of variationIds) {
        const variation = tree.nodes[variationId];
        if (!variation) continue;
        out.push(
          <span
            key={`var-${variationId}`}
            className="move-tree-variation"
            role="group"
            aria-label="Side variation"
          >
            {moveButton(variation, true, true)}
            {renderContinuation(variationId, false, true)}
          </span>,
        );
      }
      showNumber = variationIds.length > 0;
      currentParentId = main.id;
    }
    return out;
  };

  const root = tree.nodes[tree.rootId];
  const rootComment = root?.comment;
  const items = renderContinuation(tree.rootId, true, false);

  if (items.length === 0) {
    return (
      <p className="text-sm text-[var(--muted)]">
        {rootComment ?? 'Play a move on the board or load a PGN to start building a line.'}
      </p>
    );
  }

  return (
    <div className="move-tree" aria-label="Move list">
      {rootComment && <span className="move-tree-comment">{rootComment}</span>}
      {items}
    </div>
  );
}

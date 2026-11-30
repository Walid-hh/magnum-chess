import { MOVE_CLASSIFICATION_SYMBOLS } from '../../components/board';
import type { MoveClassification } from '../../domain';

export interface ClassificationBadgeProps {
  classification: MoveClassification;
  /** Show the classification name next to the glyph. */
  showLabel?: boolean;
}

export function ClassificationBadge({
  classification,
  showLabel = false,
}: ClassificationBadgeProps) {
  return (
    <span
      className="classification-badge"
      data-classification={classification}
      role="img"
      aria-label={classification}
      title={classification}
    >
      <span aria-hidden="true" className="classification-badge-symbol">
        {MOVE_CLASSIFICATION_SYMBOLS[classification]}
      </span>
      {showLabel && (
        <span aria-hidden="true" className="classification-badge-label">
          {classification}
        </span>
      )}
    </span>
  );
}

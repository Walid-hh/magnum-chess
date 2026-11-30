const HINT_STEPS = ['Concept', 'Piece', 'Move'] as const;

/**
 * The Hint Ladder's 3-step indicator, shared by Puzzles and Checkmate Pattern Drill Mode.
 * `tier` is the number of rungs revealed for the current move; 0 marks no step as current.
 */
export function HintSteps({ tier }: { tier: number }) {
  return (
    <div className="hint-steps" role="group" aria-label="Hint steps">
      {HINT_STEPS.map((label, index) => {
        const step = index + 1;
        return (
          <span
            key={label}
            className="hint-step"
            data-revealed={step < tier ? 'true' : undefined}
            aria-current={step === tier ? 'step' : undefined}
          >
            {step} {label}
          </span>
        );
      })}
    </div>
  );
}

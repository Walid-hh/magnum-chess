export function PuzzlesWorkspace() {
  return (
    <div className="grid gap-4">
      <div className="grid gap-1.5">
        <span className="eyebrow">Tactical Training</span>
        <h1 className="text-3xl tracking-tight sm:text-4xl">Puzzles</h1>
        <p className="text-[var(--muted)]">
          Solve tactical Puzzles filtered by Theme and Skill Level with a 3-tier Hint Ladder
          (Concept → Piece → Move).
        </p>
      </div>

      <section className="surface-card">
        <p className="text-sm text-[var(--muted)]">
          The static Puzzle dataset and Hint Ladder trainer will plug into this workspace.
        </p>
      </section>
    </div>
  );
}

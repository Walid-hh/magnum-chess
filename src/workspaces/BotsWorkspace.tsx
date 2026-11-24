export function BotsWorkspace() {
  return (
    <div className="grid gap-4">
      <div className="grid gap-1.5">
        <span className="eyebrow">Engine Sparring</span>
        <h1 className="text-3xl tracking-tight sm:text-4xl">Bots</h1>
        <p className="text-[var(--muted)]">
          Spar against Stockfish-powered Bots across Beginner, Intermediate, and Advanced Skill
          Levels.
        </p>
      </div>

      <section className="surface-card">
        <p className="text-sm text-[var(--muted)]">
          Named Stockfish Bots and cross-mode sparring handoff will plug into this workspace.
        </p>
      </section>
    </div>
  );
}

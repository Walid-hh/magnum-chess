---
name: proof-run
description: Run the real Magnum-Chess app with live Stockfish WASM workers and record proof that a spec works, then run code and bug reviews with 3 subagents (Claude Opus 5.5 high, Gemini 4 Neon medium, GPT-6.2 Sol medium). Use after the last ticket of a spec merges, before code-review.
---

# Proof run

1. Start the real Magnum-Chess app using the dev or production preview script in `package.json` (do not mock Stockfish WASM, browser storage, or the page). Keep the real single-threaded Stockfish WASM (`lite-single`) Web Worker pool active so evaluation, worker scheduling, and local persistence are exercised for real.
2. List the cases:
   - the happy path;
   - every failure case the spec names;
   - the edge cases you think of by reading the diff (e.g., invalid PGN/FEN, special chess rules like castling/en passant/promotion, reload mid-Game Review or mid-Drill Mode, empty or corrupt browser storage, offline mode, narrow viewport).
3. Try each case in a real browser against the running app. Capture evidence:
   - screenshots (and video for multi-step flows such as Game Review → Retry Drill, Drill Mode, or Hint Ladder progression);
   - console and network check (zero uncaught errors; no unexpected external network calls for offline flows);
   - `npm run check` (`typecheck`, `lint`, `format:check`, unit tests, `build`) and `npm run test:e2e` output.
     Save all evidence to `proof/<spec-or-feature>/` in the main checkout (gitignored). From a worktree, use `$(git rev-parse --path-format=absolute --git-common-dir)/../proof/<spec-or-feature>/` so evidence survives worktree deletion.
4. Fix what fails (delegate coding fixes to Claude Sonnet 5.5 at `effort: medium` and test updates to GPT-6.2 Sol at `reasoningEffort: medium`), then run that case again.
5. Add a `Case | Source (spec/edge) | Expected | Actual` table to the PR body, with the commit SHA it ran on and the evidence folder path.
6. Stop the local dev/preview server cleanly.
7. Code review: run the two-axis `code-review` (Standards + Spec, including `GLOSSARY.md` terminology and `docs/adr/` constraints) plus a dedicated bug-hunting review across 3 parallel subagents — **Claude Opus 5.5 (`effort: high`)**, **Gemini 4 Neon (`thought_level: medium`)**, and **GPT-6.2 Sol (`reasoningEffort: medium`)** — on the branch against the base branch. Deduplicate, verify, and fix the confirmed findings in one pass.
8. After the review fixes land, re-run every case whose code the fixes touched. Update the table rows and the SHA.

Done when every case in the list has evidence from the final commit in the table.

When a step here is wrong (e.g., a stale script command or changed worker setup), fix this file in the same PR.

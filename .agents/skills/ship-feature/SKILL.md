---
name: ship-feature
description: Take one Magnum-Chess feature end to end from idea and spec through branch, TDD tests (GPT-6.2 Sol medium), UI/UX mockup (GPT-6.2 Sol medium), build (Claude Sonnet 5.5 medium), edge cases, real Stockfish WASM browser proof (GPT-6.2 Sol medium), 3-subagent parallel review panel (Claude Opus 5.5 high, Gemini 4 Neon medium, GPT-6.2 Sol high), verdict, push, and PR. Use when the user runs /ship-feature or asks to ship a feature end to end.
---

# Ship a feature

Run the phases in order. Never skip one. Keep every message to the user short: short sentences, a few bullets, at most two questions at a time.

## Ground rules

- **Project rules win.** Read `GLOSSARY.md`, `docs/adr/`, and any `AGENTS.md` / `CLAUDE.md` first. Strict `GLOSSARY.md` terminology and local-first / single-threaded Stockfish WASM constraints apply to every spec, test, implementation, and review.
- **Model routing for Magnum-Chess:**
  - **Coding / building** (Phase 3 builders and fixes): delegate to **Claude Sonnet 5.5** (`effort: medium`).
  - **Testing, UI/UX mockups & browser computer-use proof** (Phase 2 test writers, Phase 3 UI/UX mockup generation for UI features, Phase 4 test additions, and Phase 5 live browser/computer-use QA): delegate to **GPT-6.2 Sol** (`reasoningEffort: medium`).
  - **Reviews & checks**:
    - Phase 3 task checks: delegate to **1 checker per code task** — **GPT-6.2 Sol** (`reasoningEffort: medium`); skip per-task checks on pure data, content, or barrel/wiring tasks.
    - Phase 6 review panel: delegate to 3 parallel subagents — **Claude Opus 5.5** (`effort: high`), **Gemini 4 Neon** (`thought_level: medium`), and **GPT-6.2 Sol** (`reasoningEffort: high`).
- **Git pipeline (`feat/<slug>` → commits → push → PR).** Work on a feature branch `feat/<slug>` created from `main` after Phase 1 approval—never commit directly to `main`, and keep `proof/` gitignored/untracked. Push and open a PR against `main` only when Phase 7 reaches a **Ship** verdict (unless the user explicitly asks to hold the push/PR).
- **One hard stop** for the user's OK: after the spec and plan (Phase 1). Do not branch or write code before it is approved.
- **Fix loops are capped at 2 rounds** per phase. If it still fails, stop and report it in the verdict as Blocked.
- **No one reviews their own work.** Reviewers are fresh subagents. They get the spec, the diff and the proof, never the builder's notes or reasoning.
- **Evidence, not claims.** Every "passes" needs command output or captured browser evidence from this session. Never write "should work".
- Keep a working folder at `proof/<feature-slug>/` in the project root (gitignored). Put `spec.md`, `plan.md`, `edge-cases.md`, screenshots, video and `verdict.md` there. If the project does not gitignore `proof/`, tell the user once.

## Phase 1 — Discuss, spec, and branch

1. Read the code around the feature, `GLOSSARY.md`, relevant ADRs, and any linked GitHub issues (`docs/agents/issue-tracker.md`) so questions are informed.
2. Ask the user 1–2 questions at a time: the goal, who uses it, what is out of scope, what "done" looks like. Stop when the answers are clear.
3. Write `proof/<slug>/spec.md`:
   - Goal (one or two sentences, using `GLOSSARY.md` terms)
   - Tracking issues (GitHub issue numbers, if any)
   - Acceptance criteria (numbered, each one testable)
   - Out of scope
   - Known edge cases (first draft)
4. Write `proof/<slug>/plan.md`:
   - Small tasks. For each: files it touches, tests that prove it, which tasks it depends on.
   - Mark tasks that touch no shared files as parallel.
5. Show the spec and a short version of the plan together. **Stop and wait for the user's OK.**
6. **Create the feature branch** right after approval, before writing tests or code:
   - Check `git status`. If unrelated uncommitted changes exist, stop and ask the user how to handle them.
   - Fetch/fast-forward `main` when a remote is reachable, then create and switch to `feat/<slug>` (`git checkout -b feat/<slug>`). Link any GitHub spec/ticket issues to the thread.

## Phase 2 — Tests first (TDD)

All test work in this skill follows the **`lean-tests`** skill. Load it yourself before this phase, and tell every test-writer subagent to load it first.

0. **Baseline.** Before any change, run `npm run check` (`typecheck`, `lint`, `format:check`, unit tests, `build`). Save the output to `proof/<slug>/baseline.txt`. Failures here are pre-existing: don't fix them unless asked, and list them in the verdict.
1. Spawn one test-writer subagent per task group on **GPT-6.2 Sol (`reasoningEffort: medium`)**. Brief: "Load the `lean-tests` skill and follow it", `GLOSSARY.md`, the spec, the plan task, and the project's test setup and conventions. It writes tests only, no implementation.
   - Every acceptance criterion is covered by a test, unless `lean-tests` says it earns none (e.g., type-only or framework behavior). Then the subagent says so and names what proves it instead.
   - For each test it names the break that would turn it red (the admission gate). No named break, no test.
   - Expected values come from the spec or chess rules, not from guessing the code.
2. Check the plan against the `lean-tests` budget (about one test per branch or boundary). Cut padding before running anything.
3. Run the new tests yourself. They must **fail for the right reason** (missing behavior, not a typo or import error). Save the output.
4. If a test passes already, or fails for the wrong reason, send it back.

## Phase 3 — Build

0. **UI/UX mockup (UI features only).** Before spawning UI builders, delegate to **GPT-6.2 Sol (`reasoningEffort: medium`)** to generate a self-contained UI/UX mockup at `proof/<slug>/mockup.html` directly from the approved `proof/<slug>/spec.md` and `GLOSSARY.md` (using inline SVG chess pieces so rendering is font-independent). Pass this mockup to the Phase 3 builder subagents as the UI/UX reference. Skip for non-UI features.
1. Spawn one builder subagent per task on **Claude Sonnet 5.5 (`effort: medium`)**. Run parallel tasks in a single message. Brief: `GLOSSARY.md`, relevant ADRs, spec, plan task, `proof/<slug>/mockup.html` (for UI tasks), and the failing tests, "make these pass, do not edit the tests unless they are wrong — and say so if you do". Each builder runs only its own task's tests, never the full suite.
2. **Task check (code tasks only).** As each code builder returns, spawn 1 fresh checker subagent on **GPT-6.2 Sol (`reasoningEffort: medium`)**. Skip this step for pure data/content or barrel/wiring tasks (Phase 6 covers them in the integrated diff). Give the checker only `spec.md`, that task from `plan.md`, and the diff of the files that task lists in the plan (not the whole `git diff`, since parallel builders share the tree). Never the builder's notes. It answers:
   - Does the task do what the plan asked and meet its acceptance criteria?
   - Did it follow `GLOSSARY.md` and `docs/adr/` (local-first, no `COOP`/`COEP` dependency)?
   - Did it add anything the spec puts out of scope?

   It returns PASS, or FAIL with findings in the review-panel format. Verify each finding yourself, drop false ones, and send confirmed ones back to the builder. This counts toward the 2-round fix cap.

3. When all tasks pass, run `npm run check` (and `npm run test:e2e` if present). Compare with the baseline: only new failures count. Fix them, max 2 rounds.
4. Check that no builder weakened or deleted a test. Diff the test files. If an existing test broke, follow `lean-tests` ("When a change breaks existing tests"): fix the code or update the test to the new intended behavior, never skip or loosen it.
5. **Mutation check** (from `lean-tests`): for each new test, break the line it protects, see it go red, undo your edit by hand. Never undo with `git checkout`, `git restore` or `git stash`. Save `git diff` before and confirm it matches after. Delete tests no realistic break turns red.

## Phase 4 — Edge cases

1. Extend the edge-case list from the spec. Always consider:
   - empty or malformed PGN/FEN, special chess rules (castling, en passant, promotion, stalemate, threefold repetition);
   - double clicks / rapid moves during Bot thinking, Drill Mode, or Retry Drill;
   - reload mid-flow (mid-Game Review, mid-Drill Mode, mid-Puzzle);
   - Stockfish WASM worker pool cancellation, error, or restart;
   - empty, outdated, or corrupt browser storage, and offline behavior;
   - board orientation flip and narrow/mobile viewports.
2. For each one, add a test (via **GPT-6.2 Sol `medium`**) only if it passes the `lean-tests` admission gate (the code branches on it, and nothing catches it yet). Otherwise prove it with a manual browser check, a screenshot, or an existing test. Run them.
3. Write every edge case into **`proof/<slug>/edge-cases.md`**, one row each, tested or not. Nothing is left out because it passed or seemed obvious:

   | #   | Edge case              | Found by | How it was checked       | Evidence                                | Result                     |
   | --- | ---------------------- | -------- | ------------------------ | --------------------------------------- | -------------------------- |
   | 1   | Malformed PGN import   | spec     | unit test                | `rejects malformed PGN` in `checks.txt` | ✅ passes                  |
   | 2   | Reload mid-Game Review | proof    | UI run + regression test | `ui-evidence.txt` §2, `05-reload.png`   | 🐞 bug found, fixed        |
   | 3   | Storage quota exceeded | review   | not checked              | —                                       | ⚠️ known limit: `<reason>` |
   - **Found by:** spec, phase 4, proof, or review.
   - **How it was checked:** unit test, e2e test, screenshot, video, manual command, or "not checked".
   - **Evidence:** the exact test name, file in `proof/<slug>/`, or command output. Never a claim.
   - **Result:** ✅ passes, 🐞 bug found (and fixed or open), or ⚠️ not checked / known limit, with the reason.

4. Keep the document current. When Phase 5 or 6 finds a new edge case or a bug, add a row (and update the Result when it is fixed).

## Phase 5 — Proof

Run `npm run check` and `npm run test:e2e` (plus any extra checks the project's `AGENTS.md` / `CLAUDE.md` asks for).

If the change is a UI change, delegate a **GPT-6.2 Sol (`reasoningEffort: medium`)** test subagent (role: `test`) to perform live browser/computer-use QA (`preview_*` tools) against the real app:

1. Start the real local Magnum-Chess app (dev server or static preview). Do not mock the page, browser storage, or Stockfish WASM workers.
2. Drive the real app interactively through every working state and edge case via computer-use / preview tools (`preview_open`, `preview_snapshot`, `preview_act`). Check the browser console for zero uncaught errors.
3. Screenshot each working state and each edge case.
4. If a flow matters (Game Review → Retry Drill, Drill Mode, Hint Ladder, Bot sparring), record one video of it (e.g., Playwright `recordVideo` or T3 preview recording).
5. Save all evidence in `proof/<slug>/`, then close the preview tab and stop the dev server cleanly.
6. **Open every screenshot yourself** after the subagent returns and confirm it shows the right thing.

If it is not a UI change, the command output is the proof. No screenshots or video.

## Phase 6 — Review panel

Spawn 3 fresh reviewer subagents **in one message so they run in parallel**: **Claude Opus 5.5 (`effort: high`)**, **Gemini 4 Neon (`thought_level: medium`)**, and **GPT-6.2 Sol (`reasoningEffort: high`)**. Give each the same inputs: `GLOSSARY.md`, `docs/adr/`, `spec.md`, the full diff (`git diff` plus new files), `edge-cases.md`, and the proof folder path. Do not include your opinion of the work. Each reviewer checks all applicable lenses below:

| Reviewer               | Looks for                                                                                                                                   |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Spec                   | Every acceptance criterion met? `GLOSSARY.md` terms respected? Anything out of scope added? Gaps?                                           |
| Correctness            | Bugs, wrong chess/eval logic, worker race conditions, broken error or storage handling.                                                     |
| Tests                  | Loads `lean-tests` and applies it: do tests prove the criteria? Missing cases, weak asserts, tests that can't fail, padding.                |
| Edge cases             | Missing or unproven edge cases in `edge-cases.md`. Tries to find one that breaks it.                                                        |
| Security & Local-First | XSS via untrusted PGN headers/comments, unsafe HTML injection, storage corruption, accidental backend or `COOP`/`COEP` header dependencies. |
| Code quality           | Fits project patterns, clean module boundaries, duplication, needless complexity, naming.                                                   |
| Proof                  | Opens screenshots, checks the video file exists if one was needed, checks command output matches claims.                                    |

Skip a reviewer only if its lens truly does not apply (e.g., Proof's visual part for a pure chess-logic library change). Say which ones you skipped and why.

Each reviewer returns findings in this shape:

```
- severity: blocker | major | minor
  file: path:line
  issue: one sentence
  evidence: how they know (code quote, failing input, screenshot)
```

Then:

1. **Verify each blocker and major yourself** (reproduce it or read the code). Drop findings that are false. Note why.
2. Fix confirmed blockers and majors (delegate code fixes to Claude Sonnet 5.5 `medium`, test fixes to GPT-6.2 Sol `medium`), re-run the checks, refresh the proof if the UI changed. Max 2 rounds.
3. If you fixed anything, re-run as fresh `delegate_task` runs focused on the lenses the fix touched:
   - **Narrow fixes** (1–2 files or regression tests only): re-run only the reviewer(s) who raised the open findings.
   - **Broad or architectural fixes**: re-run all 3 Phase 6 reviewers (**Claude Opus 5.5 `effort: high`**, **Gemini 4 Neon `thought_level: medium`**, and **GPT-6.2 Sol `reasoningEffort: high`**).

## Phase 7 — Verdict, push, and PR

Make sure `proof/<slug>/edge-cases.md` lists every edge case from Phases 4–6, then evaluate the verdict rules and write `proof/<slug>/verdict.md`.

### Git release (only on `Ship`)

1. **Commit cleanly on `feat/<slug>`:** Verify `git status` shows only intended tracked files (`proof/` stays ignored) and create clean conventional commit(s) (e.g., `feat: <summary> (#<issue>)`). Ensure `npm run check` passed on the final tree before committing.
2. **Push and open the PR:** Load the **`pr`** skill to write the PR body (`Summary`, `Evidence` with key check/E2E results, `Merge Danger`) and include `Closes #<n>` for every completed GitHub issue per `docs/agents/issue-tracker.md`. Push `feat/<slug>` and open the PR against `main` via `pull_request_create` (falling back to `git push -u origin feat/<slug>` + `gh pr create` if PR tools are unavailable). Link the PR to the thread if not auto-linked.
3. **Skip push/PR on `Fix first` or `Blocked`:** Leave work on `feat/<slug>` and report exactly what blocks shipping.

Give the user a short message:

```
## Verdict: Ship | Fix first | Blocked

**Why:** one or two sentences.

**Reviewers**
- Spec: ✅ / ⚠️ <one line>
- Correctness: ...
- Tests: ...
- Edge cases: ...
- Security & Local-First: ...
- Code quality: ...
- Proof: ...

**Edge cases tested:** N (✅ X pass · 🐞 Y bugs found · ⚠️ Z not checked)
- one short line per edge case: name — result
- full list: proof/<slug>/edge-cases.md

**Fixed during review:** short list (or none)
**Still open:** minors and anything not checked, with the reason
**Pre-existing failures:** from the baseline (or none)

**Proof**
- commands run + trimmed output (pass/fail counts)
- proof/<slug>/<file> — what it shows

**Git & PR**
- Branch: `feat/<slug>` (commit `<sha>`)
- PR: <full URL> (or "Not pushed — verdict is Fix first / Blocked")
```

Verdict rules:

- **Ship** — all criteria met, no open blocker or major, proof complete, and every edge case is in `edge-cases.md` with evidence or a reason.
- **Fix first** — open majors, or proof has gaps that are fixable.
- **Blocked** — an open blocker, a fix loop hit its cap, or something could not be run (say exactly what and why).

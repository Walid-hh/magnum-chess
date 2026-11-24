---
name: lean-tests
description: Use whenever writing, adding, fixing, reviewing or pruning automated tests in Magnum-Chess, or deciding whether a change needs tests at all. Keeps tests few and meaningful - each one must catch a real bug that nothing else catches.
---

# Lean tests

A test is code that someone has to read, run and maintain for as long as it exists. It earns that cost only by catching a real bug that nothing else would catch. The usual failure when tests are generated quickly is volume: tests that restate the code, repeat each other, or check that the framework or chess library works. They slow CI, bury the tests that matter, and make a green run mean less.

Write the smallest set of tests that protects the behavior, then stop. A low count is not the goal by itself; the goal is that every test left can fail for a reason that matters. Apply this to every test you write or change in the task, not only the first one.

If the user or the repo asks for something specific (TDD, a coverage threshold, a naming convention), follow it. This skill decides which tests are worth writing inside those rules.

## Start from what the code should do

- Read the change, its callers, `GLOSSARY.md`, relevant `docs/adr/` entries, the nearby tests, and the repo's test commands before writing anything.
- Take the expected behavior from outside the implementation: the user's request, a doc comment, a spec, an issue, a schema, or chess rules. What the code returns today is not evidence of what it should return.
- If the code disagrees with the stated behavior, that is a bug, not an expectation. Keep the test that shows it, put it first in your report, and leave the production fix to the user unless fixing was part of the task. Never bend an expectation to match the code.
- Where nothing states the intended behavior, test what the code plainly means to do and say in the report that the expectation comes from the code. Leave untested only what is truly ambiguous (which way a tie rounds, what an invalid value should produce) and list it as an open question. Don't write a loose assertion that accepts several answers; it catches nothing.
- Do what was asked and stay inside it: a review reports, an implementation changes files. Fix or strengthen tests you touch; mention weak or useless tests you notice nearby instead of rewriting them.

## The admission gate

Answer these before writing a test body. If any answer is no, don't write the test.

1. **Can you name the break?** State one realistic production change that is a bug and that would turn this test red. "Someone turns `>=` into `>` in Move Classification centipawn loss" qualifies. "Someone renames the constant" or "someone rewords the UI copy" does not: that is a decision, and a test that only fires on decisions is a change detector.
2. **Is that break uncaught today?** Search the existing tests first, in this file and in others (unit, integration, e2e). Already caught: write nothing. The scenario exists but its assertions are too weak to catch the break: strengthen that test. Not covered: add one.
3. **Does the code branch on what differs?** Before adding a case that differs from its neighbour only by an input value, open the production code and confirm it takes a different path for that value. A field that is passed through untouched, or one guard that rejects every malformed FEN, is one behavior and needs one test, not one per input.
4. **Is it our logic?** Test the decisions Magnum-Chess makes. TypeScript, the UI framework, and upstream chess/engine libraries have their own tests.
5. **Is the expected value independent?** Write it as a literal you worked out by hand or took from the spec. An expectation computed by the code under test, or by the same formula copied into the test, passes whatever the code does.

## What does not earn a test

- Anything TypeScript already guarantees for values created inside the codebase: types, required props, exhaustive unions, the shape of a returned object. Data arriving at runtime (imported PGN/FEN, browser storage payloads, Stockfish UCI lines) is not type-checked; that is validation, below.
- Framework and library mechanics: UI re-rendering when state changes, a prop appearing in markup as passed, router navigation, store plumbing, or upstream chess library legal-move generation.
- Getters, setters, constructors, constants, default values, re-exports and plain forwarding. Test them only when they validate, normalize, derive, or cause a side effect, and then through the first caller-visible result that depends on them.
- "Renders without crashing", "is defined", `toBeTruthy()` on a mounted component, and whole-component snapshots.
- Fields copied from input to output unchanged. One assertion inside a test that exists for another reason is enough.
- Assertions on a mock you set up yourself ("the stub was called"), unless that call is the contract at an external boundary: sending `stop` to a Stockfish worker on cancel, or refusing to write corrupt data to browser storage.
- Class names, markup structure and copy, unless they are the behavior (an `aria-*` state, a disabled control, board orientation).
- Source-text checks: grepping a file for a line or asserting that a removed function stays removed.
- Helpers that already have their own tests. Don't repeat their cases through every caller.

**Exception: contract values.** Values that external data or persisted records rely on (UCI command/output formats, `Move Classification` enum values, browser storage schema keys and version numbers, `Skill Level` tiers) may be pinned once with a single table-driven test. Take expected values from the spec or `GLOSSARY.md`. If the only source is the code itself, say so in the report so the user can check them.

## What does earn a test

- Branches and boundaries in our own logic: Move Classification thresholds (`Book`, `Brilliant`, `Best`, `Good`, `Inaccuracy`, `Mistake`, `Miss`, `Blunder`), mate-score vs centipawn conversion, accuracy calculation, empty/zero/null/max bounds.
- Local-first persistence and migrations: reading/writing Opening Course progress, Puzzle history, and saved Game Reviews in browser storage; recovering cleanly from corrupt or outdated storage schemas without wiping unrelated progress.
- Refusals: when an invalid PGN/FEN, illegal move, or corrupt storage payload is rejected, check that the forbidden side effect did not happen (no corrupt record persisted, no worker leaked, no Drill Mode progress overwritten), not only the error message.
- Parsing, validation and normalization of external input: PGN imports (comments, NAGs, variations, headers), FEN strings, and Stockfish UCI `info`/`bestmove` output.
- State transitions and rules: Learn Mode / Drill Mode move progression, Retry Drill queue generation from Mistakes and Blunders, Hint Ladder progression (`Concept` → `Piece` → `Move`), and Stockfish worker pool scheduling/cancellation/restart.
- Failure handling the user or caller can observe (worker crash, engine timeout, storage quota exceeded).
- A bug that already happened: one regression test that fails before the fix.

## Where and how to test

- Test at the public surface: an exported domain function's return value, a controller/hook's returned state, a component's rendered output and emitted events after real user interaction, or the storage adapter's public methods. A test that reaches into internals breaks on refactors and stays green on bugs.
- Use the narrowest level that can catch the break. Pure chess, classification, Hint Ladder, and PGN logic is tested directly as unit tests; UI component or e2e tests cover only what that layer adds.
- Keep one test per caller that proves the wiring: a well-tested Move Classification helper that Game Review never calls protects nothing.
- Keep collaborators real. Replace only what is slow, non-deterministic, or external: the Stockfish WASM worker binary and timers/clock. Use an in-memory implementation of the storage interface rather than stubbing individual methods. Never mock the module under test or its internal helpers. If mock setup is longer than the test, move up to a test with real parts.
- Use `it.each` with literal expected values when several inputs hit different branches of one function: one row per branch or boundary.
- One reason to fail per test. Several assertions about one outcome are fine; don't glue unrelated scenarios together to lower the count.
- Keep tests deterministic: no fixed sleeps, real timers, or dependence on test order. Use fake timers and promises you resolve yourself.
- Name the test after the behavior in `GLOSSARY.md` domain words: `"generates a Retry Drill only for Mistake and Blunder moves"`, not `"should call filterMoves"`.
- See each test fail for the right reason at least once, by writing it before the code or by breaking the code briefly. A test that has never been red has not shown it can catch anything.

## Budget

Use these as a check on your plan before writing. They are not a quota: a UCI parser with eight distinct input classes deserves eight rows.

- New logic: about one test per branch or boundary that passed the gate. Count the branches in the changed code; if you planned many more tests than that, some are duplicates.
- Bug fix: usually exactly one regression test.
- Refactor with no behavior change: no new tests. Existing tests should pass untouched. If they break, they were coupled to the implementation; rewrite them to assert behavior instead of adding more.
- Copy, layout, styling, config or type-only changes: none. Zero new tests is a valid result; say what you checked instead.

Don't write tests to raise a coverage number. If the repo enforces a threshold that the lean set does not reach, say so and let the user decide, rather than padding.

Signs you are padding: a third test with the same setup and a different literal; a `describe` block that mirrors the file's function list one to one, trivial functions included; names starting with `"should be defined"`, `"should render"` or `"should call"`; a whole batch written before any of it was run; not being able to say which bug would slip through if a given test were deleted.

## Before you finish

1. **Mutation check.** For each test, break the line it protects (flip the operator, drop the guard, return a default), run it, see it go red, and undo the break. A few realistic breaks per behavior are enough. Do it for real when a run takes seconds; reason it through otherwise.
   - Work on the real files, uncommitted changes included, and undo each break by reversing your own edit. Never undo with `git checkout`, `git restore` or `git stash`: they would also throw away uncommitted work. Save `git diff` for the files before you start and confirm it is identical when you finish.
   - Delete a test that no realistic break turns red. Two tests that fail for the same breaks are candidates to merge, not proof of duplication: first check they don't differ in input class or boundary.
2. **Report**, briefly and in this order:
   - Bugs or mismatches with the stated behavior that you found.
   - Tests added, strengthened or removed, one line each on what it protects. Count table rows as cases.
   - What you chose not to test and why, open questions about intended behavior, and weak tests you noticed nearby.
   - What you ran and what you only reasoned about. Never present a check done in your head as one you executed.

## When a change breaks existing tests

A failing test is information. First decide whether the production change was intended, then either update the test to describe the new behavior or fix the code. Don't delete the test, skip it, loosen its assertions, lower a coverage threshold or change the runner config to get a green run.

## Pruning an existing suite

When asked to clean up, reduce or audit tests:

1. Run the suite first. Note the number of tests, the runtime and anything already failing.
2. Put every test through the admission gate as if it were new: would you write it today? Give each a verdict (keep, strengthen, merge, delete, unsure). Look for duplicates across files, not only inside one.
3. Before deleting or merging, state the replacement argument: name the test that stays and still covers the same rule, input class and boundary, or say why there was nothing to protect (mock-only, tautology, framework behavior, source text).
4. Use the cheapest evidence that settles it. Reading is enough for a vacuous test. Break the code only when a deletion is uncertain or the test guards something costly (storage migrations, worker pool concurrency, evaluation/classification math), and then with a few realistic breaks.
5. Keep a regression test written for a past bug, and the only test of an important rule even when it is weak: strengthen it instead. When unsure, keep the test and list it.
6. Show the plan with counts before removing more than a handful of tests, unless the user already told you to go ahead.
7. Run the suite afterwards and report the count and runtime before and after.

## Example

```ts
// Padded: four tests for one guard + one passthrough field.
it('rejects empty PGN', ...)
it('rejects whitespace PGN', ...)
it('rejects PGN with garbage tokens', ...)
it('copies the White header to the Game Review', ...)

// Lean: one test for the malformed PGN guard, rows only where classification branches.
it('rejects malformed PGN without saving a Game Review', async () => {
  const storage = createMemoryStorage()
  await expect(importPgn(storage, '1. ???')).rejects.toThrow('INVALID_PGN')
  expect(await storage.listGameReviews()).toEqual([])
})

it.each([
  { cpLoss: 15,  expected: 'Best' },       // <= 20 cp
  { cpLoss: 21,  expected: 'Good' },       // 21..50 cp
  { cpLoss: 51,  expected: 'Inaccuracy' }, // 51..100 cp
  { cpLoss: 101, expected: 'Mistake' },    // 101..200 cp
  { cpLoss: 201, expected: 'Blunder' },    // > 200 cp
])('classifies $cpLoss cp loss as $expected', ({ cpLoss, expected }) => {
  expect(classifyMove({ cpLoss, isBook: false })).toBe(expected)
})
```

```ts
// Tests the UI framework, not Magnum-Chess
it('renders the Puzzle title prop', ...)
it('updates the selected square state on click', ...)

// Tests our Hint Ladder rule through what the player sees
it('advances the Hint Ladder from Concept to Piece to Move and disables the button at Move', async () => {
  renderPuzzle(forkPuzzle)
  await click('Hint')
  expect(screen.getByRole('status')).toHaveTextContent(forkPuzzle.hints.concept)
  await click('Hint')
  expect(screen.getByRole('status')).toHaveTextContent(forkPuzzle.hints.piece)
  await click('Hint')
  expect(screen.getByRole('status')).toHaveTextContent(forkPuzzle.hints.move)
  expect(screen.getByRole('button', { name: /hint/i })).toBeDisabled()
})
```

# Magnum-Chess V1 — Full Application Review

- **Target Baseline**: `main` @ `fce3977` (unified V1 after fast-forward merge of `feat/atelier-ui-redesign`)
- **Review Date**: 2026-12-01
- **Methodology**:
  - **Automated Baseline**: `npm run check` (`tsc --noEmit`, `eslint --max-warnings 0`, `prettier --check`, Vitest **627/627** tests across 28 files, production Vite build) + `npm run test:e2e` (Playwright **16/16** tests with live Stockfish WASM).
  - **3-Model Specialist Static Audit** (read-only, cross-verified against source):
    - _Lens 1 — Claude Opus 5.5 (`effort: high`)_: Core Engine, Chess Logic, Import & Persistence (`src/engine/`, `src/analysis/`, `src/review/`, `src/import/`, `src/storage/`, `src/domain/`, `src/store/`, `docs/adr/`).
    - _Lens 2 — GPT-6.2 Sol (`reasoningEffort: high`)_: All 6 Workspaces, Training Content Datasets & Test Suite (`src/workspaces/`, `src/openings/`, `src/checkmates/`, `src/puzzles/`, `src/bots/`, `src/hub/`, `e2e/`, `*.test.*`).
    - _Lens 3 — Gemini 4 Neon (`thought_level: high`)_: Atelier UI, CSS System, Board, Accessibility, Bundle/Perf & Domain Docs (`src/components/`, `src/styles/`, `src/assets/pieces/`, `src/lib/sound.ts`, `index.html`, `vite.config.ts`, `GLOSSARY.md`).
  - **Live Browser + Real Stockfish WASM Audit**: Production `vite preview` (`dist/`) driven in real Chromium across `1440×900`, `1024×768`, and `390×844` mobile, all 6 workspaces, 4 `App Theme`s × 2 `Color Mode`s, `Board Theme`s, `Piece Set`s, pre-paint FOUC reload, offline navigation, and corrupt storage recovery.
- **Raw Evidence Directory** (gitignored): [`proof/v1-full-app-review/`](file:///home/nappuccino/.t3/projects/magnum-chess/proof/v1-full-app-review/)

---

## Executive Summary

Magnum-Chess V1 is remarkably solid at its core: the automated suite is 100% green (**627 unit + 16 E2E tests**), the live production build runs with **0 console errors, 0 page errors, 0 unexpected remote requests, and 0 horizontal overflow** across desktop (`1440px`, `1024px`) and mobile (`390px`), and the Stockfish WASM cancellation/supersede logic holds up well under normal races.

Across ~41k LOC, the multi-specialist + live browser audit verified **0 P0 Critical**, **4 P1 High**, **15 P2 Medium**, and **14 P3 Low** defects, alongside high-leverage bundle-splitting, test-hygiene, domain-doc (`GLOSSARY.md` / ADRs), issue-tracker, and product-UX recommendations.

| Severity        | Count  | Headline Themes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| --------------- | :----: | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **P0 Critical** | **0**  | No crash-on-boot, data-corruption-by-default, or broken-core-loop blockers.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| **P1 High**     | **4**  | Unlayered `.surface-card` breaking Tailwind `p-0` on reference cards; global `ChessBoard` arrow-key hijack; `PromotionPicker` missing modal focus trap; `Offline ready` pill without a Service Worker.                                                                                                                                                                                                                                                                                                                                                                                                                        |
| **P2 Medium**   | **15** | Engine worker-creation hang; single worker crash failing whole `Game Review`; silent permanent IndexedDB→memory fallback; `Retry Drill` replaying solved positions & discarding solves on exit; delayed Hub review clobbering newer Analysis load; Model Game `Spar vs. Bot` starting already checkmated; Live Drill engine hints recommending repetition draws; 2 chess-content inaccuracies (Légal's Mate, Scandinavian `8...Bb4`); unstyled `.retry-summary`; muted `AudioContext` wake-up & Safari interruption drop; hardcoded Light/Dark contrast bugs; `390px` popover/tab cramping; `EvaluationGraph` 100+ Tab stops. |
| **P3 Low**      | **14** | PGN null moves (`--`), threefold repetition ignored in evals, cancel-during-save race, partial corrupt-record validation, `recordPuzzleAttempt` unhandled rejection, Lichess variant pagination, MultiPV mixed-depth sort, Opening resume resetting to move 0, stale Puzzle Concept hint text, `AppearancePopover` z-index trapping, missing font weights (`700`/`800`), `PatternBookmarkButton` missing `aria-pressed`, dark-square coord contrast under highlights, Catalog Skill Level filter UI inconsistency.                                                                                                            |

---

## 1. Confirmed Defects

### P0 Critical

None verified.

---

### P1 High

#### P1-1. Unlayered `.surface-card` overrides Tailwind v4 `p-0` on Opening & Checkmate reference cards

- **Where**: [`src/styles/workspaces.css:4-12`](file:///home/nappuccino/.t3/projects/magnum-chess/src/styles/workspaces.css#L4-L12), [`src/workspaces/openings/OpeningCourseView.tsx:471`](file:///home/nappuccino/.t3/projects/magnum-chess/src/workspaces/openings/OpeningCourseView.tsx#L471), [`src/workspaces/checkmates/CheckmatePatternView.tsx:421`](file:///home/nappuccino/.t3/projects/magnum-chess/src/workspaces/checkmates/CheckmatePatternView.tsx#L421)
- **Cause**: `workspaces.css` is unlayered, so `.surface-card { padding: 18px; }` unconditionally outranks Tailwind v4's `@layer utilities { .p-0 { padding: 0; } }` per the CSS Cascade Layers specification (verified in `dist/assets/index-*.css`).
- **Impact**: Every `Opening Course` and `Checkmate Pattern` reference card (`<section className="surface-card grid p-0">`) renders `18px` outer padding around `.ref-tabs` (preventing the tab divider border from reaching the card edges) _plus_ another `18px` horizontal padding inside `.ref-panel` (`px-[18px] py-4`), creating a 36px horizontal inset.
- **Recommended fix**: Wrap shared component primitives in `src/styles/workspaces.css` (and other custom stylesheets) inside `@layer components { ... }` so Tailwind utility overrides work predictably everywhere.

#### P1-2. Global `ChessBoard` keyboard listener hijacks page scrolling and `Analysis` import `tablist` arrows

- **Where**: [`src/components/board/ChessBoard.tsx:311-331`](file:///home/nappuccino/.t3/projects/magnum-chess/src/components/board/ChessBoard.tsx#L311-L331), [`src/workspaces/AnalysisWorkspace.tsx:814-839`](file:///home/nappuccino/.t3/projects/magnum-chess/src/workspaces/AnalysisWorkspace.tsx#L814-L839)
- **Cause**: `ChessBoard` attaches a `window` `keydown` listener calling `event.preventDefault()` for `ArrowLeft`, `ArrowRight`, `ArrowUp`, `ArrowDown`, `Home`, and `End` whenever focus isn't inside `<input>`, `<textarea>`, `<select>`, or `contentEditable`. Meanwhile, `AnalysisWorkspace`'s `Paste PGN / FEN` / `Import from Chess.com / Lichess` `role="tablist"` has no `onKeyDown` handler or roving `tabIndex`.
- **Impact**:
  1. Focusing `Paste PGN / FEN` (`role="tab"`) and pressing `ArrowRight` steps the chessboard instead of switching tabs (verified by both Lens 2 and Lens 3).
  2. Keyboard users cannot scroll the page, operate `<details>`, or navigate an open `AppearancePopover` using `ArrowUp`/`ArrowDown`/`Home`/`End` on any workspace containing a board.
- **Recommended fix**: Ignore board navigation keys when an overlay/dialog (`AppearancePopover`, `PromotionPicker`) is open or when focus is inside interactive composite widgets (`[role="tablist"]`, `[role="menu"]`, `[role="dialog"]`); add roving `tabIndex` + arrow-key handling with `stopPropagation()` to `AnalysisWorkspace`'s source `tablist` (ideally via a shared `Tabs` primitive); consider scoping `ArrowUp`/`ArrowDown`/`Home`/`End` or requiring board focus so vertical page scrolling remains intact.

#### P1-3. `PromotionPicker` declares `aria-modal="true"` without focus management, trapping, or restoration

- **Where**: [`src/components/board/PromotionPicker.tsx:30-88`](file:///home/nappuccino/.t3/projects/magnum-chess/src/components/board/PromotionPicker.tsx#L30-L88)
- **Cause**: Renders `<div role="dialog" aria-modal="true">` and handles `Escape`, but never moves focus into the dialog on open, never traps `Tab`/`Shift+Tab`, and never restores focus to the trigger/board on close.
- **Impact**: Promoting a pawn via keyboard/screen reader leaves focus behind the backdrop; pressing `Tab` walks straight onto background workspace controls.
- **Recommended fix**: Focus the first promotion button (Queen) on mount, wrap `Tab`/`Shift+Tab` (and optional `ArrowUp`/`ArrowDown`) among the 4 choices, and restore prior focus on cancel/select.

#### P1-4. `"Offline ready"` status pill is factually false on reload or cold Stockfish start (ADR-0001 gap)

- **Where**: [`src/components/layout/AppShell.tsx:212-218`](file:///home/nappuccino/.t3/projects/magnum-chess/src/components/layout/AppShell.tsx#L212-L218), [`vite.config.ts:1-49`](file:///home/nappuccino/.t3/projects/magnum-chess/vite.config.ts#L1-L49), [`index.html:1-55`](file:///home/nappuccino/.t3/projects/magnum-chess/index.html#L1-L55)
- **Cause**: The desktop rail permanently displays a green-dot `Offline ready` pill, yet there is no Service Worker, Cache API precaching, or PWA manifest. `public/stockfish/stockfish-18-lite-single.wasm` (7.3 MB) is unhashed and only fetched lazily when an engine first starts.
- **Impact**: Opening the `Training Hub`, going offline, and either reloading the tab or opening `Analysis`/`Bots` for the first time fails completely (contradicting both the pill and ADR-0001's "support offline training" commitment).
- **Recommended fix**: Either ship a real Service Worker (e.g., `vite-plugin-pwa` / Workbox precaching the app shell + runtime/pre-caching `/stockfish/*` and wiring the pill to actual SW registration state) **or** relabel the pill honestly (e.g., `"Local storage · No account"`) and update ADR-0001.

---

### P2 Medium

#### Engine, Chess Logic & Persistence

- **P2-1. Stockfish adapter hangs forever if `new Worker()` throws** _(probe-confirmed)_
  - **Where**: [`src/engine/StockfishWorkerAdapter.ts:119`](file:///home/nappuccino/.t3/projects/magnum-chess/src/engine/StockfishWorkerAdapter.ts#L119), [`:176`](file:///home/nappuccino/.t3/projects/magnum-chess/src/engine/StockfishWorkerAdapter.ts#L176), [`:248-256`](file:///home/nappuccino/.t3/projects/magnum-chess/src/engine/StockfishWorkerAdapter.ts#L248-L256)
  - **Cause**: `void this.startNext()` is fire-and-forget; `ensureWorker()` runs `createWorker()` inside it without `try/catch`. If `new Worker(url)` throws (CSP `worker-src`, cross-origin `BASE_URL`, `SecurityError`), `startNext()` rejects unhandled while `this.active` holds the unsettled request forever.
  - **Impact**: Every subsequent `analyze()` queues indefinitely. Protective `try { engineFactory() }` blocks in [`CheckmatesWorkspace.tsx:59`](file:///home/nappuccino/.t3/projects/magnum-chess/src/workspaces/CheckmatesWorkspace.tsx#L59) and [`useRetryDrill.ts:81-85`](file:///home/nappuccino/.t3/projects/magnum-chess/src/workspaces/analysis/useRetryDrill.ts#L81-L85) never fire because worker construction is lazy, preventing `liveDrill.ts`'s deterministic fallback from ever activating.
  - **Fix**: Catch errors inside `startNext()` / `ensureWorker()` and route them into `handleCrash(...)`.

- **P2-2. A single worker crash or startup timeout discards an entire `Game Review`**
  - **Where**: [`src/engine/workerPool.ts:133`](file:///home/nappuccino/.t3/projects/magnum-chess/src/engine/workerPool.ts#L133), [`src/review/gameReview.ts:150-170`](file:///home/nappuccino/.t3/projects/magnum-chess/src/review/gameReview.ts#L150-L170), [`src/engine/StockfishWorkerAdapter.ts:36`](file:///home/nappuccino/.t3/projects/magnum-chess/src/engine/StockfishWorkerAdapter.ts#L36)
  - **Cause**: `Promise.all(...).catch(halt; throw)` aborts the entire pool if any single ply hits an `EngineCrashedError` (such as a low-end device compiling 4×7.3 MB WASM instances simultaneously and missing the 10 s `uciok` timeout).
  - **Fix**: Retry a failed item 1–2 times on a healthy/fresh worker (optionally shrinking pool concurrency on OOM/timeout) before failing the whole review.

- **P2-3. IndexedDB open failure silently and permanently degrades to in-memory storage**
  - **Where**: [`src/storage/browserStorage.ts:100-103`](file:///home/nappuccino/.t3/projects/magnum-chess/src/storage/browserStorage.ts#L100-L103), [`:121-137`](file:///home/nappuccino/.t3/projects/magnum-chess/src/storage/browserStorage.ts#L121-L137)
  - **Cause**: Any single `openDatabase()` rejection (`blocked`, transient `UnknownError`, or `VersionError` across tabs) permanently assigns `fallback = createMemoryStorage()` for the remainder of the session with no error or UI warning.
  - **Impact**: Existing saved reviews and progress disappear for the session; new progress appears to save cleanly (`saveGameReview` resolves) and vanishes on reload.
  - **Fix**: Retry IndexedDB opening before committing to memory fallback, and expose a degraded-storage state/banner to the UI.

#### Workspaces, Training Loops & Content

- **P2-4. `Training Hub` `Retry Drill` handoff replays already-solved positions**
  - **Where**: [`src/hub/progressSummary.ts:233`](file:///home/nappuccino/.t3/projects/magnum-chess/src/hub/progressSummary.ts#L233), [`src/workspaces/analysis/useRetryDrill.ts:77`](file:///home/nappuccino/.t3/projects/magnum-chess/src/workspaces/analysis/useRetryDrill.ts#L77)
  - **Impact**: With 1 of 2 mistakes solved, `Training Hub` displays **`Retry Drill · 1 left`**, then clicking it opens **`Mistake 1 of 2`** starting on the already-solved position because `useRetryDrill.start` builds the full queue without filtering `completedRetryPlies`.
  - **Fix**: Share one queue-filtering helper between `progressSummary.ts` and `useRetryDrill.ts` (filtering out completed plies on resume, with an explicit option to replay all).

- **P2-5. Clicking `Exit Drill` discards accepted `Retry Drill` solves**
  - **Where**: [`src/workspaces/analysis/useRetryDrill.ts:65-73`](file:///home/nappuccino/.t3/projects/magnum-chess/src/workspaces/analysis/useRetryDrill.ts#L65-L73), [`:120-128`](file:///home/nappuccino/.t3/projects/magnum-chess/src/workspaces/analysis/useRetryDrill.ts#L120-L128)
  - **Impact**: Playing the best move and getting positive feedback, then clicking **Exit Drill** before finishing the queue, loses all solves because persistence (`onCompleteRef.current(...)`) only runs inside `next()` when `isRetryDrillComplete(advanced)` is true.
  - **Fix**: Persist each solved ply incrementally (or flush accepted plies on `exit()`).

- **P2-6. Delayed `Training Hub` saved-review load can overwrite a newer `Analysis` position**
  - **Where**: [`src/workspaces/AnalysisWorkspace.tsx:352`](file:///home/nappuccino/.t3/projects/magnum-chess/src/workspaces/AnalysisWorkspace.tsx#L352), [`:693`](file:///home/nappuccino/.t3/projects/magnum-chess/src/workspaces/AnalysisWorkspace.tsx#L693)
  - **Cause**: Async saved-review handoff read lacks a request/generation guard against subsequent user board loads (pasting a FEN/PGN or clicking `New board`).
  - **Fix**: Increment a load-generation token on every board/game replacement and ignore stale async review resolutions.

- **P2-7. Opening `Model Game` → `Spar vs. Bot` can start an already-checkmated game**
  - **Where**: [`src/workspaces/openings/OpeningCourseView.tsx:170`](file:///home/nappuccino/.t3/projects/magnum-chess/src/workspaces/openings/OpeningCourseView.tsx#L170), [`src/openings/courses/white/italianGame.ts:507`](file:///home/nappuccino/.t3/projects/magnum-chess/src/openings/courses/white/italianGame.ts#L507), [`src/bots/botSession.ts:161`](file:///home/nappuccino/.t3/projects/magnum-chess/src/bots/botSession.ts#L161)
  - **Impact**: Stepping to the final move of a `Model Game` ending in mate (e.g., Italian Game `20.Qf7#`, Evergreen Game, Sicilian Dragon miniature) and clicking `Spar vs. Bot` launches a Bot match that immediately ends in checkmate with zero sparring moves.
  - **Fix**: Disable `Spar vs. Bot` on terminal positions (checkmate/stalemate/draw) with a clear tooltip, or guard in `BotsWorkspace` before starting a session.

- **P2-8. Endgame `Checkmate Pattern` Live Drill engine hints can recommend an immediate repetition draw**
  - **Where**: [`src/checkmates/liveDrill.ts:169`](file:///home/nappuccino/.t3/projects/magnum-chess/src/checkmates/liveDrill.ts#L169), [`:257-266`](file:///home/nappuccino/.t3/projects/magnum-chess/src/checkmates/liveDrill.ts#L257-L266)
  - **Cause**: Unlike the deterministic fallback (which checks `options.positionCounts`), the Stockfish engine path accepts `lines[0]?.pv[0]` without checking whether playing it triggers a threefold repetition from the current attempt's history.
  - **Fix**: Reject engine hint moves whose resulting `positionKey` has already occurred `>= 2` times (request MultiPV or fall back to `chooseFallbackMove`).

- **P2-9. Content inaccuracy: Légal's Mate classic `Puzzle` is advertised as forced Mate in 3 despite an escape**
  - **Where**: [`src/puzzles/data/classicPuzzles.ts:55`](file:///home/nappuccino/.t3/projects/magnum-chess/src/puzzles/data/classicPuzzles.ts#L55)
  - **Cause**: After White's required `Nxe5`, Black has `...Qe7` avoiding mate in 3 (the scripted `...Bxd1` line is a greedy trap, not a forced mate).
  - **Fix**: Either re-tag/re-describe as a mating trap / tactical win instead of forced Mate in 3, or adjust the setup position so mate is genuinely forced.

- **P2-10. Content inaccuracy: Scandinavian Defense `8...Bb4` teaches wrong attack/pin geometry**
  - **Where**: [`src/openings/courses/black/scandinavianDefense.ts:114-117`](file:///home/nappuccino/.t3/projects/magnum-chess/src/openings/courses/black/scandinavianDefense.ts#L114-L117), [`:242`](file:///home/nappuccino/.t3/projects/magnum-chess/src/openings/courses/black/scandinavianDefense.ts#L242)
  - **Cause**: Both the Learn Mode note and quiz explanation claim `"The c3 knight is pinned by the bishop and the queen together"`. In the position after `8...Bb4`, the bishop on `b4` blocks the queen on `a5` (only `Bb4` attacks `c3`) and White's bishop on `d2` shields `e1` so `Nc3` is not pinned to the king.
  - **Fix**: Rewrite the `8...Bb4` teaching note and quiz question/explanation to reflect the actual threat (pressuring `c3` / preparing to disrupt White's queenside before `O-O-O`).

#### UI, Contrast, Audio & Accessibility

- **P2-11. Missing `.retry-summary` CSS leaves `Retry Drill` completion summary unstyled**
  - **Where**: [`src/workspaces/analysis/RetryDrillPanel.tsx:149-158`](file:///home/nappuccino/.t3/projects/magnum-chess/src/workspaces/analysis/RetryDrillPanel.tsx#L149-L158)
  - **Cause**: `<dl className="retry-summary text-sm">` has no matching rule in any stylesheet; Tailwind Preflight zeroes `<dd>` margins so the key/value metrics collapse into an unaligned flat stack.
  - **Fix**: Style `.retry-summary` in `src/styles/analysis.css` (e.g., 2-column grid with `tabular-nums` values aligned right).

- **P2-12. `src/lib/sound.ts` wakes OS audio when muted and drops sound after Safari audio interruption**
  - **Where**: [`src/lib/sound.ts:345-359`](file:///home/nappuccino/.t3/projects/magnum-chess/src/lib/sound.ts#L345-L359), [`:387-401`](file:///home/nappuccino/.t3/projects/magnum-chess/src/lib/sound.ts#L387-L401), [`:451-453`](file:///home/nappuccino/.t3/projects/magnum-chess/src/lib/sound.ts#L451-L453)
  - **Cause**: (1) Module-level capture listeners instantiate and resume an `AudioContext` on first click/keypress even when `soundEnabled === false`. (2) Once `ctx.state === 'running'`, unlock listeners detach permanently; if iOS/macOS Safari later sets `ctx.state` to `'interrupted'`/`'suspended'`, Chessground's `setTimeout`-deferred move callback fails to resume outside a user gesture.
  - **Fix**: Gate unlock on `soundEnabled` (lazily unlocking on first enabled interaction/toggle), and attach a `statechange` listener on `ctx` to re-arm unlock listeners whenever `state !== 'running'`.

- **P2-13. Hardcoded parchment/charcoal/black colors lose legibility in Light/Dark modes and ignore `Piece Set`**
  - **Where**: [`src/styles/analysis.css:214-222`](file:///home/nappuccino/.t3/projects/magnum-chess/src/styles/analysis.css#L214-L222), [`:374-380`](file:///home/nappuccino/.t3/projects/magnum-chess/src/styles/analysis.css#L374-L380); [`src/workspaces/analysis/PlayerBar.tsx:25-63`](file:///home/nappuccino/.t3/projects/magnum-chess/src/workspaces/analysis/PlayerBar.tsx#L25-L63)
  - **Verified contrast ratios**:
    - `.review-accuracy[data-side='white']` (`#f4e5cc` top border) against Light Mode `--well` (`#f4eee4`–`#eef1f6`): **1.05:1 – 1.10:1**.
    - `.engine-line-score[data-positive='true']` (`#f4e5cc` bg, no border) on Light Mode `--well`: **1.08:1 – 1.10:1** badge edge; `[data-positive='false']` (`#2a2723`) on Dark Mode `--well`: **1.22:1**.
    - Anonymous Black `KingSilhouette` (`#000` fill & stroke) on Dark Mode `.player-bar-avatar` (`--raised`): **1.41:1 – 1.42:1**, and hardcoded to Cburnett instead of respecting the active `Piece Set`.
  - **Fix**: Replace hardcoded hexes with theme tokens + subtle 1px hairline borders, and render anonymous `PlayerBar` kings via `CgPiece` on a neutral contrasting chip.

- **P2-14. Narrow mobile (`390px`) cramping in `AppearancePopover` board grid and 4-column `.ref-tabs`**
  - **Where**: [`src/styles/shell.css:403-405`](file:///home/nappuccino/.t3/projects/magnum-chess/src/styles/shell.css#L403-L405), [`:474-481`](file:///home/nappuccino/.t3/projects/magnum-chess/src/styles/shell.css#L474-L481); [`src/styles/workspaces.css:373-391`](file:///home/nappuccino/.t3/projects/magnum-chess/src/styles/workspaces.css#L373-L391)
  - **Impact**: `.appearance-boards` forces 5 columns into `316px` (`53px` text width, cramping `"Tournament Green"`), and `.ref-tabs` forces 4 equal columns at `390px` (~`76px` per tab, wrapping `"Defense & Spotting it early"` to 4 lines).
  - **Fix**: Use a 3-column grid (or `auto-fit`) for `.appearance-boards` below `420px`, and horizontally scrollable tabs (`display: flex; overflow-x: auto; white-space: nowrap`) or a 2×2 grid for `.ref-tabs` below `520px`.

- **P2-15. `EvaluationGraph` inserts 80–150+ Tab stops into keyboard navigation**
  - **Where**: [`src/workspaces/analysis/EvaluationGraph.tsx:94-117`](file:///home/nappuccino/.t3/projects/magnum-chess/src/workspaces/analysis/EvaluationGraph.tsx#L94-L117)
  - **Impact**: Every ply renders `<rect role="button" tabIndex={0}>`, forcing keyboard users to press `Tab` ~100 times to cross a 50-move review graph.
  - **Fix**: Use a single roving `tabIndex` on the active/selected ply with `ArrowLeft`/`ArrowRight` (calling `stopPropagation()`) to step across plies.

---

### P3 Low

1. **PGN null moves (`--`) accepted as fake moves (`a8a8`)** _(probe-confirmed)_ — [`src/analysis/gameTree.ts:80-92`](file:///home/nappuccino/.t3/projects/magnum-chess/src/analysis/gameTree.ts#L80-L92): `chess.js` 1.4 (`strict: false`) accepts `--` as `{ san: '--', uci: 'a8a8' }`, poisoning `Game Review` classification, sacrifice math, and `Retry Drill`. Reject null moves on mainlines.
2. **Evaluations ignore move history (threefold repetition blind spot)** — [`src/review/gameReview.ts:73-82,155`](file:///home/nappuccino/.t3/projects/magnum-chess/src/review/gameReview.ts#L73-L82), [`src/review/retryDrill.ts:107-112`](file:///home/nappuccino/.t3/projects/magnum-chess/src/review/retryDrill.ts#L107-L112): Sending bare `position fen …` fails to penalize a winning side walking into threefold repetition.
3. **Cancel-during-save still persists `Game Review`** — [`src/review/gameReview.ts:240-247`](file:///home/nappuccino/.t3/projects/magnum-chess/src/review/gameReview.ts#L240-L247), [`src/workspaces/analysis/useGameReview.ts:105`](file:///home/nappuccino/.t3/projects/magnum-chess/src/workspaces/analysis/useGameReview.ts#L105): Contradicts documented "Nothing is saved on cancel" and leaves the UI list out of sync with IndexedDB.
4. **Incomplete corrupt-record validation in `normalizeGameReview`** — [`src/storage/normalize.ts:194-220`](file:///home/nappuccino/.t3/projects/magnum-chess/src/storage/normalize.ts#L194-L220): `whiteAccuracy: null` passes `!== undefined` and crashes `formatAccuracy` (`null.toFixed`), and a `null` entry inside `moves` crashes `countClassifications`.
5. **Unhandled rejection in `recordPuzzleAttempt` on quota error** — [`src/storage/browserStorage.ts:263-272`](file:///home/nappuccino/.t3/projects/magnum-chess/src/storage/browserStorage.ts#L263-L272): Awaits `tx.store.put` before `tx.done` instead of `Promise.all([tx.store.put(...), tx.done])`.
6. **Lichess import returns short/empty for variant players & tight 15 s Chess.com budget** — [`src/import/gameImport.ts:19,268,306`](file:///home/nappuccino/.t3/projects/magnum-chess/src/import/gameImport.ts#L306): Requests `max=limit` without `perfType` and drops variants client-side; 4 sequential Chess.com requests share one 15 s timer.
7. **MultiPV mixes lines from different search depths** — [`src/engine/uci.ts:112`](file:///home/nappuccino/.t3/projects/magnum-chess/src/engine/uci.ts#L112), [`src/bots/StockfishBotEngine.ts:62-65`](file:///home/nappuccino/.t3/projects/magnum-chess/src/bots/StockfishBotEngine.ts#L62-L65): Stopping mid-iteration mixes depth _d_ line 1 with depth _d−1_ lines 2–N; re-sorting by score can elevate stale lines.
8. **`Opening Course` resume restarts at move 0 & clicking active `Learn Mode` resets progress** — [`src/workspaces/TrainingHubWorkspace.tsx:197`](file:///home/nappuccino/.t3/projects/magnum-chess/src/workspaces/TrainingHubWorkspace.tsx#L197), [`src/workspaces/openings/OpeningCourseView.tsx:78,125`](file:///home/nappuccino/.t3/projects/magnum-chess/src/workspaces/openings/OpeningCourseView.tsx#L78).
9. **`Puzzle` Concept hints stay stale on later plies & requesting a hint snaps scrubbing to live** — [`src/puzzles/puzzleSession.ts:209`](file:///home/nappuccino/.t3/projects/magnum-chess/src/puzzles/puzzleSession.ts#L209), [`src/workspaces/PuzzlesWorkspace.tsx:115`](file:///home/nappuccino/.t3/projects/magnum-chess/src/workspaces/PuzzlesWorkspace.tsx#L115).
10. **`AppearancePopover` (`z-index: 50`) trapped inside `z-index: 40` sticky stacking contexts** — [`src/components/layout/AppShell.tsx:167-220`](file:///home/nappuccino/.t3/projects/magnum-chess/src/components/layout/AppShell.tsx#L167-L220), [`src/styles/shell.css:69-72,216-219,248-251`](file:///home/nappuccino/.t3/projects/magnum-chess/src/styles/shell.css#L69-L72): On mobile, `.magnum-tabbar` paints above `.magnum-topbar`'s popover shadow. Render via portal or hoist outside the sticky header/rail.
11. **Missing loaded font weights cause faux-bold synthesis** — [`src/styles/fonts.css:1-11`](file:///home/nappuccino/.t3/projects/magnum-chess/src/styles/fonts.css#L1-L11) vs [`board.css:115,191,234`](file:///home/nappuccino/.t3/projects/magnum-chess/src/styles/board.css#L115) (`JetBrains Mono 700` not loaded; badge uses `750 system-ui`) and [`analysis.css:575,603`](file:///home/nappuccino/.t3/projects/magnum-chess/src/styles/analysis.css#L575) (`Inter 800` not loaded).
12. **`PatternBookmarkButton` omits `aria-pressed` and diverges visually from Opening `BookmarkButton`** — [`src/workspaces/checkmates/CheckmatePatternView.tsx:71-96`](file:///home/nappuccino/.t3/projects/magnum-chess/src/workspaces/checkmates/CheckmatePatternView.tsx#L71-L96) vs [`src/workspaces/openings/CourseBadges.tsx:14-38`](file:///home/nappuccino/.t3/projects/magnum-chess/src/workspaces/openings/CourseBadges.tsx#L14-L38).
13. **Dark-square coordinates dip to 2.76:1–3.59:1 under translucent last-move/selected highlights** — [`src/styles/board-themes.css:14-37,65-75`](file:///home/nappuccino/.t3/projects/magnum-chess/src/styles/board-themes.css#L14-L37) (`walnut`, `royal-plum`, `charcoal-marble`; partially mitigated by `--board-coord-halo`).
14. **Inconsistent `Skill Level` filter control across sibling catalogs** _(live visual check)_ — `Opening Catalog` uses a native `<select>` dropdown (`All v`) while `Checkmate Catalog` uses a segmented pill control (`All | Beginner | Intermediate | Advanced`).

---

## 2. Live Browser & Real Stockfish WASM Audit Evidence

Executed against the production `vite preview` build (`http://127.0.0.1:4173`) in real Chromium with unmocked Stockfish 18 WASM workers (`public/stockfish/stockfish-18-lite-single.wasm`). Full run log: [`proof/v1-full-app-review/live-audit-report.json`](file:///home/nappuccino/.t3/projects/magnum-chess/proof/v1-full-app-review/live-audit-report.json).

- **Console errors**: `0`
- **Uncaught page errors**: `0`
- **Unexpected remote requests**: `0` (100% local fonts, SVGs, JS, CSS, Stockfish WASM)
- **Automated suite**: `npm run check` PASS (**627/627** unit tests, 0 TS/ESLint/Prettier errors) · `npm run test:e2e` PASS (**16/16** Playwright tests)

| Case                                                                                                               | Viewport / Config                                   | Result | Evidence                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------- | :----: | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Training Hub` landing canvas, Knight/Pawn artwork & rail                                                          | `1440×900` · Atelier Indigo Dark                    |  PASS  | [`01-hub-desktop-dark.png`](file:///home/nappuccino/.t3/projects/magnum-chess/proof/v1-full-app-review/01-hub-desktop-dark.png)                                                                                                                                                                                                                                                                                           |
| `Analysis` PGN load + live Stockfish WASM `Game Review` + `Move Classification` + `Player Bar`s                    | `1440×900` · Atelier Indigo Dark                    |  PASS  | [`02-analysis-game-review.png`](file:///home/nappuccino/.t3/projects/magnum-chess/proof/v1-full-app-review/02-analysis-game-review.png)                                                                                                                                                                                                                                                                                   |
| `Analysis` → `Retry Drill` entry                                                                                   | `1440×900` · Atelier Indigo Dark                    |  PASS  | [`03-analysis-retry-drill.png`](file:///home/nappuccino/.t3/projects/magnum-chess/proof/v1-full-app-review/03-analysis-retry-drill.png)                                                                                                                                                                                                                                                                                   |
| `Opening Catalog` `MiniBoard` thumbnails → `Learn Mode` → `Drill Mode` → `Opening Move Quiz`                       | `1440×900` · Atelier Indigo Dark                    |  PASS  | [`04-openings-catalog.png`](file:///home/nappuccino/.t3/projects/magnum-chess/proof/v1-full-app-review/04-openings-catalog.png), [`05-openings-learn.png`](file:///home/nappuccino/.t3/projects/magnum-chess/proof/v1-full-app-review/05-openings-learn.png), [`06-openings-quiz.png`](file:///home/nappuccino/.t3/projects/magnum-chess/proof/v1-full-app-review/06-openings-quiz.png)                                   |
| `Checkmate Catalog` → Endgame `Checkmate Pattern` `Drill Mode` + `Hint Ladder`                                     | `1440×900` · Atelier Indigo Dark                    |  PASS  | [`07-checkmates-catalog.png`](file:///home/nappuccino/.t3/projects/magnum-chess/proof/v1-full-app-review/07-checkmates-catalog.png), [`08-checkmates-live-drill.png`](file:///home/nappuccino/.t3/projects/magnum-chess/proof/v1-full-app-review/08-checkmates-live-drill.png)                                                                                                                                            |
| `Puzzles` + 3-step `Hint Ladder` (Concept → Piece highlight)                                                       | `1440×900` · Atelier Indigo Dark                    |  PASS  | [`09-puzzles-hint-ladder.png`](file:///home/nappuccino/.t3/projects/magnum-chess/proof/v1-full-app-review/09-puzzles-hint-ladder.png)                                                                                                                                                                                                                                                                                     |
| `Bots` selector → live Stockfish sparring board                                                                    | `1440×900` · Atelier Indigo Dark                    |  PASS  | [`10-bots-selector.png`](file:///home/nappuccino/.t3/projects/magnum-chess/proof/v1-full-app-review/10-bots-selector.png), [`11-bots-game.png`](file:///home/nappuccino/.t3/projects/magnum-chess/proof/v1-full-app-review/11-bots-game.png)                                                                                                                                                                              |
| 4 `App Theme`s × 2 `Color Mode`s (8 combos) + `Board Theme` override + `Atelier` `Piece Set` + `AppearancePopover` | `1440×900` · All 8 palettes                         |  PASS  | [`12-hub-light-indigo.png`](file:///home/nappuccino/.t3/projects/magnum-chess/proof/v1-full-app-review/12-hub-light-indigo.png), [`15-appearance-popover-open.png`](file:///home/nappuccino/.t3/projects/magnum-chess/proof/v1-full-app-review/15-appearance-popover-open.png), [`16-analysis-plum-atelier.png`](file:///home/nappuccino/.t3/projects/magnum-chess/proof/v1-full-app-review/16-analysis-plum-atelier.png) |
| Reload persistence & pre-paint no-FOUC (`DOMContentLoaded` attrs === hydrated attrs)                               | `1440×900` · Tournament Club + Royal Plum + Atelier |  PASS  | `live-audit-report.json` (`pre-paint-no-fouc`)                                                                                                                                                                                                                                                                                                                                                                            |
| Desktop auto-collapse layout                                                                                       | `1024×768` · Analysis                               |  PASS  | [`17-desktop-1024-analysis.png`](file:///home/nappuccino/.t3/projects/magnum-chess/proof/v1-full-app-review/17-desktop-1024-analysis.png)                                                                                                                                                                                                                                                                                 |
| Mobile layout across all 6 workspaces (`overflowX: false`, 0 clipped controls)                                     | `390×844` · All 6 routes                            |  PASS  | [`18-mobile-hub.png`](file:///home/nappuccino/.t3/projects/magnum-chess/proof/v1-full-app-review/18-mobile-hub.png) – [`23-mobile-bots.png`](file:///home/nappuccino/.t3/projects/magnum-chess/proof/v1-full-app-review/23-mobile-bots.png)                                                                                                                                                                               |
| In-session offline navigation (`context.setOffline(true)`)                                                         | `390×844` · SPA routing                             |  PASS  | `live-audit-report.json` (`offline-navigation`)                                                                                                                                                                                                                                                                                                                                                                           |
| Corrupt `localStorage` JSON + invalid enum recovery                                                                | `1440×900` · Fresh context                          |  PASS  | `live-audit-report.json` (`corrupt-storage-recovery`, 0 errors)                                                                                                                                                                                                                                                                                                                                                           |

**Visual inspection notes from screenshots**:

- Overall Atelier visual craft is high across Dark & Light modes, `Royal Plum` + `Atelier` pieces, and `390px` mobile.
- Visual inspection spotted P3-14 (`Opening Catalog` `<select>` vs `Checkmate Catalog` segmented `Skill Level` control) and confirmed `Checkmate Catalog` / `CheckmateDrillPanel` copy says `"exercises"` (flagged under `GLOSSARY.md` drift below).

---

## 3. Architecture, Performance & Test Health

### Architecture & Maintainability

1. **CSS Cascade Layer hygiene**: Only `themes.css` and one selector in `training-hub.css` use `@layer`. Moving component primitives in `workspaces.css`, `shell.css`, `board.css`, and `analysis.css` into `@layer components` prevents silent Tailwind utility overrides (P1-1). Also drop the mostly-dead `@import 'chessground/assets/chessground.brown.css'` in `board.css:2` (inlining only `square.check`) and clean up unused legacy tokens (`--gold`, `--on-gold`, `--good`, `--bad`, `--radius`, `--muted-strong`).
2. **Engine `analyze()` contract ambiguity**: Being superseded or stopped _resolves_ with partial lines rather than signaling completion vs. interruption, forcing `gameReview.ts:157` to silently record `cp 0` while `retryDrill.ts:113` throws. Returning `{ lines, completed }` (or rejecting with `SupersededError`) makes callers explicit.
3. **Decouple `Move Classification` from visual `EvaluationBar` math**: `classify.ts` routes `expectedPoints` through `whiteBarPercent`; separating win-probability math from bar visual scaling prevents UI tweaks from altering accuracy scores.
4. **Separate `runGameReview` compute from storage persistence**: `gameReview.ts:241-246` persists internally even though `useGameReview` owns save errors and refresh queueing.
5. **Typed `CrossModeHandoff` & unified Analysis game-replacement controller**: Replace the loose optional-field `CrossModeHandoff` (which forces a `fen` even for course IDs or puzzle filters) with a discriminated union, consolidate Analysis board/review/drill/avatar replacement behind one request-guarded controller, extract a shared accessible `Tabs` component across `OpeningReference`, `PatternReference`, and `AnalysisWorkspace`, and share ply-scrubbing between `Bots` and `Puzzles`.
6. **Deduplicate small chess/util helpers**: `terminalScore` (`retryDrill` vs `gameReview`), `PIECE_VALUES` (`classify`, `liveDrill`, `playerBarLogic`), `positionKey` (`ecoBook` vs `drillSession`), and abort-error factories (`import` vs `engine`).

### Performance, Bundle & Memory

- **Monolithic 1.02 MB JS bundle (`dist/assets/index-BUglDwzh.js`: 1,027.5 kB raw / 319.9 kB gzip — triggers Vite's >500 kB chunk warning)**:
  - [`src/App.tsx:4-9`](file:///home/nappuccino/.t3/projects/magnum-chess/src/App.tsx#L4-L9) eagerly imports all 6 workspaces.
  - [`src/hub/progressSummary.ts:1-13`](file:///home/nappuccino/.t3/projects/magnum-chess/src/hub/progressSummary.ts#L1-L13) eagerly imports the entire `openingCatalog` (**345 KB**), `checkmateCatalog` (**130 KB**), and `puzzles` dataset (**89 KB**) just to read counts, titles, and line/drill IDs on the landing screen.
  - **Opportunity**: `React.lazy` workspaces + lightweight metadata manifests for the `Training Hub` can cut initial landing JS by >50%.
- **Stockfish WASM pool lifecycle & hash reuse**:
  - Every `Game Review` spins up a brand-new 2–4 worker pool (`gameReview.ts:144`), re-fetching/instantiating 7.3 MB of WASM per worker each time, and there is no app-wide worker budget across live Analysis + Review + Retry + Bots + Checkmates (peak ~5 concurrent workers).
  - Interleaved work stealing (`workerPool.ts:121`) prevents workers from seeing consecutive plies, forfeiting transposition-table (hash) reuse. Contiguous chunks per worker + a warm reusable pool (or shared `WebAssembly.Module`) would speed up reviews noticeably.
- **IndexedDB full-table reads on every save**: `useGameReview.ts:210` calls `refreshSaved()`, reading and normalizing _every_ saved review (including full PGNs with `%clk` comments) without using the `by-updatedAt` index or enforcing a retention cap.
- **Font asset packaging**: `@fontsource` emits 20 font files (10 `.woff2` + 10 legacy `.woff`). Variable font packages (`@fontsource-variable/*`) would fix missing `700`/`800` weights (P3-11) while cutting asset count.

### Test Health ([`lean-tests/SKILL.md`](file:///home/nappuccino/.t3/projects/magnum-chess/.agents/skills/lean-tests/SKILL.md))

- **High-value tests to keep**: Opening SAN replay (`courses.test.ts`), Puzzle UCI replay (`puzzleDataset.test.ts`), real Stockfish WASM worker & calibration E2E tests.
- **Real gaps to add**:
  1. Partially solved `Retry Drill` resume queue & solve persistence across `Exit Drill` (catches P2-4 & P2-5).
  2. Delayed Hub saved-review read raced against a fresh FEN paste (catches P2-6).
  3. Throwing `createWorker` in `StockfishWorkerAdapter` (catches P2-1).
  4. Engine-path threefold-repetition guard in `liveDrill.ts` (catches P2-8).
  5. Defensive-escape validator for numbered `Mate in N` puzzles in `puzzleDataset.test.ts` (catches P2-9).
  6. Golden/property tests for `Move Classification` & accuracy across mate↔cp transitions, Black-to-move FENs, and repetition draws.
- **Brittle / low-value assertions to trim**:
  1. Hardcoded total catalog counts in browser E2E (`e2e/training.spec.ts:228,384`, e.g., Checkmate total `66`) that break whenever new content is authored.
  2. Narrowing `e2e/training.spec.ts:339` (currently looping up to 25 live Stockfish moves under a 150 ms budget, sensitive to host CPU speed) to a tighter real-worker round-trip while relying on injected-engine unit tests for full draw/cancellation branches.

---

## 4. Domain Docs, `GLOSSARY.md`, Candidate ADRs & Tracker Hygiene

### ADR Compliance & Drift

- **ADR-0001 (`Local-First Client-Side Architecture`)**: Compliant on zero backend / storage abstraction, **drifted** on _"support offline training"_ (no Service Worker/precache for reloads or cold WASM) and _"saved analyses"_ (only `Game Review`s persist; free-form Analysis trees/variations do not).
- **ADR-0002 (`Single-Threaded Stockfish WASM with Worker Pool`)**: Compliant on `lite-single` + 2–4 worker pool inside `Game Review`, though worker count is not capped globally across workspaces.

### Proposed `GLOSSARY.md` Updates (Ready to Apply After Sign-Off)

**Conflicts to resolve**:

1. **`Retry Drill`** (`GLOSSARY.md:51`): Currently says _"where the player made a Mistake or Blunder"_. Code (`retryDrill.ts:7-13`) also drills `Inaccuracy` and `Miss`, while `RetryDrillPanel.tsx:30` labels every entry `"Mistake"`. Decide whether to expand the glossary + UI copy to include `Inaccuracy` and `Miss` (recommended) or tighten the queue to `Mistake` & `Blunder`.
2. **`Exercise` in Checkmate Drill Mode**: `GLOSSARY.md:63` lists `Exercise` under `_Avoid_` for `Puzzle`, yet Checkmate `Drill Mode` UI calls each drill position an `"Exercise"`. Either add a canonical term (**Checkmate Position** or **Drill Position**) or explicitly scope `Exercise` as allowed for Checkmate `Drill Mode`.
3. **`Model Game`** (`GLOSSARY.md:25`): Defined as _"historical or master-level"_, while `sicilianDragon.ts:441` ships a composed illustrative game. Either broaden the definition slightly (_"historical, master-level, or instructive model game"_) or swap in a historical Dragon game.
4. **Minor UI/code alignment**: Change `"Practice vs Bot"` (`CheckmatePatternView.tsx:260`) to `"Spar vs. Bot"` (used everywhere else); note code-level `ThemeMode` / `data-theme` vs canonical `Color Mode` and UCI `Skill Level` (0–20) vs canonical `Skill Level` (Beginner/Intermediate/Advanced).

**Missing domain terms to add**:

- **Accuracy**: Percentage summary (0–100%) produced by a `Game Review` measuring how closely a side's moves tracked Stockfish's expected-points curve.
- **Evaluation Bar** & **Evaluation Graph**: Vertical live advantage bar and full-game ply-by-ply advantage chart in `Analysis` / `Game Review`.
- **Player Bar**: Compact header/footer strip above and below the `Analysis` board showing player name, rating, avatar/monogram, captured pieces, and material lead.
- **Square Coords**: Optional per-square algebraic coordinate overlay independent of edge coordinates.
- **Live Drill**: Engine-backed `Drill Mode` variant (used in Endgame `Checkmate Pattern`s) where Stockfish defends dynamically from any legal player move rather than following a fixed script.
- **Cross-Mode Handoff**: Navigating from one workspace to another with a preloaded position, course, saved `Game Review`, or `Bot` match.
- **Move Badge**: Editorial annotation tag (`Key idea`, `Pawn break`, `Typical trap`, `Critical defense`, `Turning point`) on pivotal moves in an `Opening Course` `Learn Mode`, distinct from `Move Classification`.
- **Opening Book (ECO)**: Built-in Encyclopedia of Chess Openings recognizer used by `Game Review` to tag `Book` moves and name the played opening, distinct from curated `Opening Course`s.

### Candidate ADRs (`docs/adr/`)

All four satisfy the 3 ADR criteria (hard to reverse, surprising without context, genuine trade-off):

- **ADR-0003: Zero-FOUC Appearance Bootstrap & Offline Bundled Assets** — Inline pre-paint script in `index.html` mirroring `src/domain/appearance.ts`, `@fontsource` self-hosted fonts, Vite-inlined SVG `Piece Set`s, and Web Audio PCM synthesis (`src/lib/sound.ts`) instead of external CDNs/MP3s.
- **ADR-0004: Hybrid Live Drill Mode with Deterministic Heuristic Fallback** — Why Endgame `Checkmate Pattern`s use real-time Stockfish defense + `liveDrill.ts`'s deterministic fallback instead of static move trees.
- **ADR-0005: `Move Classification` & Accuracy Calibration Model** — Expected-points logistic curve (`0.00368208`), band thresholds, swing guards, and "Chess.com middleground" calibration from `#35`.
- **ADR-0006: Normalize-on-Read Storage & Client-Side Hash Routing** — Why `StorageRepository` normalizes legacy/corrupt shapes on read instead of imperative IndexedDB data migrations, and why navigation uses hash routes + store `CrossModeHandoff` payloads for static-host portability.

### GitHub Issue Tracker Hygiene (`Walid-hh/magnum-chess`)

All 12 currently open issues appear implemented on `main` (`fce3977`) and are candidates to close once you confirm:

- **`#17`, `#18`, `#19`, `#20`, `#21`, `#22`** (_Spec & tickets: Deeper Opening Catalog Courses — Thumbnails, History, Thorough Plans & Opening Move Quiz_): Shipped on `main` in PR #31 (`849cdaa`); never closed in GitHub.
- **`#40`, `#41`, `#42`, `#43`, `#44`, `#45`** (_Spec & tickets: Modern Chess Atelier UI Redesign_): Shipped on `main` in `fce3977`; ready to close once P1-1 / P1-4 / P2-13 / P2-14 triage is decided.

---

## 5. Prioritized Product & UX Suggestions (Non-Defect)

1. **True Offline PWA Support**: Add `vite-plugin-pwa` (precaching app shell + caching `/stockfish/*` on first load or opt-in warm-up) and wire the `Offline ready` pill to real Service Worker readiness + `navigator.onLine`.
2. **Smarter `Training Hub` Resume Handoffs**:
   - Surface the most recent unfinished `Checkmate Pattern` with a direct CTA to its first unsolved position (`progressSummary.ts:195` already computes in-progress patterns).
   - Default `Retry Drill` side to the side the player chose when handing off a `Bot` game (`BotsWorkspace` / `botSession` already label the player `"You"`).
3. **Quiz & Puzzle Feedback Upgrades**:
   - Add a `"Retake missed questions"` mode to `Opening Move Quiz`.
   - Show Clean / Assisted / Failed counts together alongside Streak in `PuzzlesWorkspace` (and align numeric typography to `var(--font-mono)` `tabular-nums` like `Training Hub` and `Game Review`).
4. **Resumable `Game Review` + Per-Search Watchdog**: Cache completed per-ply evaluations in memory during a review so cancelling or hitting a worker error can resume from the last ply, and add a depth-scaled per-search timeout alongside the startup handshake timeout.
5. **Storage Health Visibility**: Call `navigator.storage.persist()` / `estimate()` and show a non-intrusive notice if browser storage is unavailable or near quota so users never unknowingly lose progress.
6. **Unify Visual Craft Details**: Render anonymous `PlayerBar` kings with the active `Piece Set`, unify `Opening Catalog` and `Checkmate Catalog` `Skill Level` filters, and add a subtle `?` keyboard-shortcut cheat sheet.

---

## 6. Suggested Triage Buckets

When you're ready to act on this review, you can tell me which buckets to execute:

- **Bucket A — Release-Blocking Fix Pass (Recommended now on `main` or a `fix/v1-review` PR)**: Fix all **4 P1s** + the high-impact **P2s** (P2-1–P2-15, especially engine hang, Retry Drill bugs, Live Drill repetition guard, content fixes, `.retry-summary`, contrast & mobile cramping).
- **Bucket B — Domain Docs & Tracker Hygiene**: Apply the `GLOSSARY.md` updates, write `ADR-0003`–`ADR-0006`, update `ADR-0001`, and close stale shipped issues `#17–#22` (and `#40–#45`).
- **Bucket C — Performance & Architecture Follow-Up Issues**: File labeled GitHub Issues for bundle code-splitting (`React.lazy` + Hub manifests), Service Worker / PWA offline caching (if deferred from Bucket A), warm Stockfish pool + chunked hash reuse, and the Product/UX suggestions you want to build next.

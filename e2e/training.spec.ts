import { expect, test, type Locator, type Page } from '@playwright/test';
import { Chess } from 'chess.js';
import { playMove } from './board';

/** Gathers uncaught page errors and console errors for the lifetime of the page. */
function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() !== 'error') return;
    const { url } = message.location();
    // The app ships no favicon, so Chromium's own request for one is the single tolerated 404.
    if (url.endsWith('/favicon.ico')) return;
    errors.push(`${message.text()} ${url}`);
  });
  return errors;
}

/** Measures text boxes since the coordinate elements themselves can fill the entire square. */
function measureCoordinates(board: Locator, orientation: 'white' | 'black') {
  return board.evaluate((stage, side) => {
    const surface = stage.querySelector('cg-board')!.getBoundingClientRect();
    const width = surface.width / 8;
    const height = surface.height / 8;
    const files = side === 'white' ? 'abcdefgh' : 'hgfedcba';
    const ranks = side === 'white' ? '87654321' : '12345678';
    const measure = (selector: string) =>
      [...stage.querySelectorAll(selector)].map((element) => {
        const range = document.createRange();
        range.selectNodeContents(element);
        return { text: element.textContent ?? '', box: range.getBoundingClientRect() };
      });
    const labels = measure('.square-coord');
    const rankLabels = measure('coords.ranks coord');
    const fileLabels = measure('coords.files coord');
    const corners = [
      ...labels.map((label) => ({
        ...label,
        column: files.indexOf(label.text.charAt(0)),
        row: ranks.indexOf(label.text.charAt(1)),
        right: false,
        bottom: false,
      })),
      ...rankLabels.map((label) => ({
        ...label,
        column: 0,
        row: ranks.indexOf(label.text),
        right: false,
        bottom: true,
      })),
      ...fileLabels.map((label) => ({
        ...label,
        column: files.indexOf(label.text.toLowerCase()),
        row: 7,
        right: true,
        bottom: true,
      })),
    ];
    const misplaced = corners.filter(({ box, column, row, right, bottom }) => {
      const x = box.left + box.width / 2 - surface.left - column * width;
      const y = box.top + box.height / 2 - surface.top - row * height;
      return (
        x <= 0 ||
        x >= width ||
        y <= 0 ||
        y >= height ||
        x > width / 2 !== right ||
        y > height / 2 !== bottom
      );
    });
    const overlaps = corners.flatMap((label, index) =>
      corners
        .slice(index + 1)
        .filter(
          (other) =>
            Math.min(label.box.right, other.box.right) > Math.max(label.box.left, other.box.left) &&
            Math.min(label.box.bottom, other.box.bottom) > Math.max(label.box.top, other.box.top),
        )
        .map((other) => `${label.text} overlaps ${other.text}`),
    );

    return {
      squareLabels: new Set(labels.map(({ text }) => text)).size,
      edgeRanks: new Set(rankLabels.map(({ text }) => text)).size,
      edgeFiles: new Set(fileLabels.map(({ text }) => text)).size,
      misplaced: misplaced.map(({ text }) => text),
      overlaps,
    };
  }, orientation);
}

test('learns and drills an Opening Course Line, resumes it from the Hub and spars from its end', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Browse Opening Catalog' }).click();
  const side = page.getByRole('group', { name: 'Filter by side' });
  const courses = page.getByRole('article');
  const italian = courses.filter({ has: page.getByRole('heading', { name: 'Italian Game' }) });
  await expect(courses).toHaveCount(16);
  await side.getByRole('button', { name: 'Black' }).click();
  await expect(courses).toHaveCount(8);
  await expect(courses.filter({ hasText: 'Caro-Kann Defense' })).toBeVisible();
  await expect(italian).toHaveCount(0);
  await side.getByRole('button', { name: 'White' }).click();
  await expect(courses).toHaveCount(8);
  await italian.getByRole('button', { name: 'Bookmark Italian Game' }).click();
  await expect(italian.getByRole('button', { name: 'Bookmark Italian Game' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await italian.getByRole('button', { name: /Open Opening Course/ }).click();

  await page.getByRole('button', { name: 'Next move' }).click();
  const explanation = page.getByRole('region', { name: 'Move explanation' });
  await expect(explanation).toContainText('Claims the centre');
  await page.getByRole('button', { name: 'Go to end' }).click();
  await expect(explanation).toContainText('Line learned');
  await page.getByRole('button', { name: 'Drill Mode' }).click();
  const board = page.getByRole('region', { name: 'Italian Game Drill Mode board' });
  await expect(board).toBeVisible();
  await expect(page.locator('.player-bar')).toHaveCount(0);
  const moves = [
    ['e2', 'e4'],
    ['g1', 'f3'],
    ['f1', 'c4'],
    ['c2', 'c3'],
    ['d2', 'd4'],
    ['c3', 'd4'],
    ['c1', 'd2'],
    ['b1', 'd2'],
    ['e4', 'd5'],
    ['d1', 'b3'],
    ['e1', 'g1'],
    ['f1', 'e1'],
  ] as const;
  const feedback = page.getByRole('status', { name: 'Drill feedback' });
  for (const [index, [from, to]] of moves.entries()) {
    await playMove(board, from, to);
    await expect(feedback).toContainText(`Move ${index + 1} of ${moves.length}`);
  }
  await expect(page.getByText('Line drilled!')).toBeVisible();
  await expect(page.getByText('1 / 3 Lines learned · 1 / 3 drilled')).toBeVisible();
  await page.getByRole('button', { name: 'Training Hub', exact: true }).click();
  const resume = page.getByRole('button', { name: 'Resume Italian Game' });
  await expect(resume).toContainText('1/3 learned · 1/3 drilled');
  await page.reload();
  await expect(resume).toContainText('1/3 learned · 1/3 drilled');
  await expect(page.getByRole('list', { name: 'Bookmarked Opening Courses' })).toContainText(
    'Italian Game',
  );
  await resume.click();
  await expect(page.getByText('1 / 3 Lines learned · 1 / 3 drilled')).toBeVisible();
  await page.getByRole('button', { name: 'Go to end' }).click();
  await page.getByRole('button', { name: 'Spar vs. Bot' }).click();
  await expect(page.getByRole('region', { name: 'Sparring position' })).toContainText(
    'Italian Game',
  );
});

test('climbs the Hint Ladder and persists an assisted Puzzle solve in the Hub and Puzzles', async ({
  page,
}) => {
  // Select the first classic deterministically while exercising the real puzzle picker.
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
  await page.goto('/');
  const launch = page.getByRole('button', { name: 'Solve Classics Puzzles' });
  await launch.click();
  await expect(page.getByRole('heading', { name: "Fool's Mate" })).toBeVisible();
  const ladder = page.getByRole('region', { name: 'Hint Ladder' });
  await ladder.getByRole('button', { name: 'Hint: Concept' }).click();
  await expect(ladder.getByRole('listitem')).toHaveCount(1);
  await ladder.getByRole('button', { name: 'Hint: Piece' }).click();
  await expect(ladder.getByRole('listitem').nth(1)).toContainText('on d8');
  await ladder.getByRole('button', { name: 'Hint: Move' }).click();
  await expect(ladder.getByRole('listitem').nth(2)).toContainText('Play Qh4#');
  await expect(ladder.getByRole('button', { name: 'All hints shown' })).toBeDisabled();

  await playMove(page.getByRole('region', { name: 'Puzzle board' }), 'd8', 'h4', 'black');
  await expect(page.getByText('Solved with the Hint Ladder.')).toBeVisible();
  const stats = page.getByRole('region', { name: 'Puzzle stats' });
  await expect(stats.getByText('Assisted', { exact: true }).locator('..')).toHaveText('Assisted1');

  await page.getByRole('button', { name: 'Training Hub', exact: true }).click();
  const hub = page.getByRole('region', { name: 'Puzzles', exact: true });
  await expect(hub.getByText('Assisted', { exact: true }).locator('..')).toHaveText('Assisted1');
  await page.reload();
  await expect(hub.getByText('Assisted', { exact: true }).locator('..')).toHaveText('Assisted1');
  await expect(hub.getByText('Clean', { exact: true }).locator('..')).toHaveText('Clean0');
  await expect(hub.getByText('Streak', { exact: true }).locator('..')).toHaveText('Streak1');
  await launch.click();
  await expect(stats.getByText('Assisted', { exact: true }).locator('..')).toHaveText('Assisted1');
});

test('quick-launches a Bot, receives a Stockfish reply and hands the played game to Analysis', async ({
  page,
}) => {
  await page.goto('/');
  const quickLaunch = page.getByRole('list', { name: 'Quick-launch Bots' });
  await quickLaunch.getByRole('button', { name: 'Play Casual Cal' }).click();
  await page.getByRole('button', { name: 'Start Match vs. Casual Cal' }).click();
  await expect(page.getByRole('heading', { name: 'vs. Casual Cal' })).toBeVisible();
  expect(await page.evaluate(() => window.crossOriginIsolated)).toBe(false);
  await playMove(page.getByRole('region', { name: 'Bot game board' }), 'e2', 'e4');
  const firstRow = page.getByRole('list', { name: 'Move list' }).getByRole('listitem').first();
  await expect(firstRow).toHaveText(/^1\. e4 \S+$/, { timeout: 15_000 });
  const position = await page
    .getByRole('region', { name: 'Bot game board' })
    .getAttribute('data-fen');
  if (!position) throw new Error('Bot game has no board position');
  await page.getByRole('button', { name: 'Analyze / Game Review' }).click();
  await expect(page.getByRole('region', { name: 'Interactive chess board' })).toHaveAttribute(
    'data-fen',
    position,
  );
  await expect(page.getByRole('heading', { level: 1, name: 'Analysis' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Run Game Review' })).toBeEnabled();
  await expect(page.getByRole('button', { name: /^1\.\s*e4$/ })).toBeVisible();
});

test('studies and drills a Checkmate Pattern and keeps its progress in the Catalog and Hub', async ({
  page,
}) => {
  const errors = collectErrors(page);
  await page.goto('/#/checkmates');
  const patterns = page.getByRole('article');
  await expect(patterns).toHaveCount(22);
  const category = page.getByRole('group', { name: 'Filter by category' });
  for (const [name, count] of [
    ['Piece Coordination', 5],
    ['King-Attack & Sacrificial', 5],
    ['Opening Traps', 3],
    ['Back-Rank & Corner', 4],
  ] as const) {
    await category.getByRole('button', { name }).click();
    await expect(patterns).toHaveCount(count);
  }
  await page
    .getByRole('group', { name: 'Filter by Skill Level' })
    .getByRole('button', { name: 'Beginner' })
    .click();
  await expect(patterns).toHaveCount(1);

  const card = page.getByRole('article', { name: 'Back-Rank Mate' });
  await card.getByRole('button', { name: 'Bookmark Back-Rank Mate' }).click();
  const bookmarked = card.getByRole('button', { name: 'Remove bookmark Back-Rank Mate' });
  await expect(bookmarked).toBeVisible();
  await page.getByRole('button', { name: 'Bookmarked' }).click();
  await expect(patterns).toHaveCount(1);
  await card.getByRole('button', { name: /Open Checkmate Pattern/ }).click();

  await expect(page.getByText('Not learned yet · 0 / 3 exercises drilled')).toBeVisible();
  for (let ply = 1; ply <= 4; ply += 1) {
    await page.getByRole('button', { name: 'Next move' }).click();
  }
  await expect(page.getByRole('region', { name: 'Move explanation' })).toContainText(
    'Move 4 of 4 · Checkmate',
  );
  await expect(page.getByText('Learned · 0 / 3 exercises drilled')).toBeVisible();

  await page.getByRole('button', { name: 'Drill Mode' }).click();
  await page.getByRole('button', { name: 'Exercise 2' }).click();
  const ladder = page.getByRole('region', { name: 'Hint Ladder' });
  const rungs = ladder.getByRole('listitem');
  await ladder.getByRole('button', { name: 'Hint', exact: true }).click();
  await expect(rungs).toHaveCount(1);
  await expect(rungs.nth(0)).toContainText('Only one piece defends the back rank');
  await ladder.getByRole('button', { name: 'Next hint' }).click();
  await expect(rungs).toHaveCount(2);
  await expect(rungs.nth(1)).toContainText('Lead with your queen');
  await ladder.getByRole('button', { name: 'Next hint' }).click();
  await expect(rungs.nth(2)).toContainText('Qd8+ forces');
  await expect(ladder.getByRole('button', { name: 'Next hint' })).toBeDisabled();

  const board = page.getByRole('region', { name: 'Back-Rank Mate Drill Mode board' });
  await playMove(board, 'd2', 'd8');
  // The defender's forced …Rxd8 is played automatically.
  await expect(board).toHaveAttribute('data-fen', /^3r2k1\/5ppp\/8\/8\/8\/8\/5PPP\/3R2K1 w /);
  await playMove(board, 'd1', 'd8');
  await expect(page.getByRole('region', { name: 'Exercise complete' })).toContainText(
    'Exercise solved!',
  );
  await expect(page.getByText('Learned · 1 / 3 exercises drilled')).toBeVisible();

  await page.reload();
  await expect(card).toContainText('Learned · 1 / 3 exercises drilled');
  await expect(bookmarked).toBeVisible();

  await page.getByRole('button', { name: 'Training Hub', exact: true }).click();
  const hub = page.getByRole('region', { name: 'Checkmate Patterns', exact: true });
  await expect(hub).toContainText('1 / 22 patterns learned');
  await expect(hub).toContainText('1 / 66 drills completed');
  await hub.getByRole('button', { name: 'Open Back-Rank Mate' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Back-Rank Mate' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('mates a live Endgame Checkmate defender with Stockfish hints and keeps the solved badge', async ({
  page,
}) => {
  test.setTimeout(90_000);
  const errors = collectErrors(page);
  await page.addInitScript(() => {
    const stockfishMoves: string[] = [];
    Object.assign(window, { stockfishMoves });
    const NativeWorker = window.Worker;
    window.Worker = class extends NativeWorker {
      constructor(url: string | URL, options?: WorkerOptions) {
        super(url, options);
        if (!String(url).includes('/stockfish/')) return;
        this.addEventListener('message', ({ data }) => {
          const move = typeof data === 'string' && /^bestmove ([a-h][1-8][a-h][1-8])\b/.exec(data);
          if (move) stockfishMoves.push(move[1]!);
        });
      }
    };
  });
  const workerMoves = () =>
    page.evaluate(() => (window as unknown as { stockfishMoves: string[] }).stockfishMoves);
  await page.goto('/#/checkmates');
  const queenCard = page.getByRole('article', { name: 'Queen & King Mate' });
  async function openLiveExercise() {
    const category = page.getByRole('button', { name: 'Endgame Checkmates' });
    await expect(category).toBeVisible();
    await category.click();
    await queenCard.getByRole('button', { name: /Open Checkmate Pattern/ }).click();
    await page.getByRole('button', { name: 'Drill Mode' }).click();
    await page.getByRole('button', { name: /Exercise 2/i }).click();
  }
  await openLiveExercise();

  const board = page.getByRole('region', { name: 'Queen & King Mate Drill Mode board' });
  const ladder = page.getByRole('region', { name: 'Hint Ladder' });
  const rungs = ladder.getByRole('listitem');
  const completion = page.getByRole('region', { name: 'Exercise complete' });

  // Follow the UI's current suggestion so the test tolerates legal Stockfish tie-breaks.
  let defenderReplies = 0;
  for (let turn = 0; turn < 25; turn += 1) {
    const fen = await board.getAttribute('data-fen');
    if (!fen) throw new Error('Live exercise is missing its board position');
    const position = new Chess(fen);

    await ladder.getByRole('button', { name: 'Hint', exact: true }).click();
    if (turn === 0) {
      await expect(rungs).toHaveCount(1);
      await expect(rungs.nth(0)).toContainText('Concept');
    }
    await ladder.getByRole('button', { name: 'Next hint' }).click();
    await expect(rungs).toHaveCount(2, { timeout: 15_000 });
    if (turn === 0) await expect(rungs.nth(1)).toContainText('Piece');
    await ladder.getByRole('button', { name: 'Next hint' }).click();
    await expect(rungs).toHaveCount(3);
    const hint = (await rungs.nth(2).innerText()).match(/\b([KQ][a-h][1-8][+#]?)(?!\w)/);
    if (!hint) throw new Error('Move hint did not include king or queen SAN');
    const move = position.move(hint[1]!);
    await expect(board).toHaveAttribute('data-arrows', new RegExp(move.from + move.to));

    const searchesBeforeMove = (await workerMoves()).length;
    await playMove(board, move.from, move.to);
    if (position.isCheckmate()) break;

    // Observe the real worker's UCI result and verify the board used that reply.
    await expect
      .poll(async () => (await workerMoves()).length, { timeout: 15_000 })
      .toBeGreaterThan(searchesBeforeMove);
    const reply = (await workerMoves())[searchesBeforeMove]!;
    position.move({ from: reply.slice(0, 2), to: reply.slice(2) });
    await expect(board).toHaveAttribute('data-fen', position.fen());
    defenderReplies += 1;
  }

  expect(defenderReplies).toBeGreaterThan(0);
  await expect(completion).toBeVisible();
  await page.reload();
  await expect(queenCard).toContainText('1 / 3 exercises drilled');
  await openLiveExercise();
  await expect(
    page.getByRole('button', { name: /Exercise 2/i }).getByLabel('Solved', { exact: true }),
  ).toBeVisible();

  await page.getByRole('button', { name: 'Training Hub', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Checkmate Patterns', exact: true })).toContainText(
    '1 / 66 drills completed',
  );
  expect(errors).toEqual([]);
});

test('toggles Coords and Square Coords independently, without overlap, and remembers them', async ({
  page,
}) => {
  const errors = collectErrors(page);
  await page.goto('/#/analysis');
  const board = page.getByRole('region', { name: 'Interactive chess board' });
  await expect(board.locator('cg-board')).toBeVisible();
  const coords = page.getByRole('button', { name: /^(Hide|Show) coordinates$/ });
  const squareCoords = page.getByRole('button', { name: /^(Hide|Show) square coordinates$/ });
  const expectBoard = async (
    edge: boolean,
    perSquare: boolean,
    side: 'white' | 'black' = 'white',
  ) => {
    await expect(board).toHaveAttribute('data-orientation', side);
    await expect(coords).toHaveAttribute('aria-pressed', String(edge));
    await expect(squareCoords).toHaveAttribute('aria-pressed', String(perSquare));
    await expect(board.locator('coords coord')).toHaveCount(edge ? 16 : 0);
    await expect(board.locator('.square-coord')).toHaveCount(perSquare ? 64 : 0);
    expect(await measureCoordinates(board, side)).toEqual({
      squareLabels: perSquare ? 64 : 0,
      edgeRanks: edge ? 8 : 0,
      edgeFiles: edge ? 8 : 0,
      misplaced: [],
      overlaps: [],
    });
  };

  await expectBoard(true, false);
  await squareCoords.click();
  await expectBoard(true, true);
  // The labels must not swallow clicks meant for the board.
  await playMove(board, 'e2', 'e4');
  await expect(board).toHaveAttribute('data-fen', /^rnbqkbnr\/pppppppp\/8\/8\/4P3\//);
  await coords.click();
  await expectBoard(false, true);
  await squareCoords.click();
  await expectBoard(false, false);

  await coords.click();
  await squareCoords.click();
  await page.getByRole('button', { name: 'Flip board' }).click();
  await expectBoard(true, true, 'black');
  // A phone-sized board is where the two label sets have the least room.
  await page.setViewportSize({ width: 390, height: 844 });
  await expectBoard(true, true, 'black');
  await coords.click();
  await expectBoard(false, true, 'black');

  await page.reload();
  await expectBoard(false, true);
  expect(errors).toEqual([]);
});

test('unlocks Web Audio on the first gesture, sounds moves and steps, and stays silent when muted', async ({
  playwright,
  launchOptions,
  headless,
  baseURL,
}) => {
  // A browser of its own, so the autoplay policy a visitor gets is enforced.
  const browser = await playwright.chromium.launch({
    ...launchOptions,
    headless,
    args: [...(launchOptions.args ?? []), '--autoplay-policy=document-user-activation-required'],
  });
  try {
    const page = await browser.newPage({ baseURL });
    const errors = collectErrors(page);
    // Observes the real audio path: every call is recorded and passed through to Chromium.
    await page.addInitScript(() => {
      const NativeContext = window.AudioContext;
      // Read before any automation call, which Chromium would count as a user gesture.
      const probe = new NativeContext();
      const audio = {
        stateAtLoad: probe.state,
        contexts: [] as AudioContext[],
        starts: [] as Array<{ state: string; ended: boolean }>,
        elementPlays: 0,
      };
      void probe.close();
      Object.assign(window, { audioLog: audio });
      window.AudioContext = class extends NativeContext {
        constructor(options?: AudioContextOptions) {
          super(options);
          audio.contexts.push(this);
        }
      };
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        const entry = { state: this.context.state as string, ended: false };
        audio.starts.push(entry);
        this.addEventListener('ended', () => {
          entry.ended = true;
        });
        start.apply(this, args);
      };
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        audio.elementPlays += 1;
        return play.call(this);
      };
    });
    const readAudio = () =>
      page.evaluate(() => {
        const { audioLog } = window as unknown as {
          audioLog: {
            stateAtLoad: string;
            contexts: AudioContext[];
            starts: Array<{ state: string; ended: boolean }>;
            elementPlays: number;
          };
        };
        return {
          stateAtLoad: audioLog.stateAtLoad,
          contexts: audioLog.contexts.map(({ state }) => state),
          starts: audioLog.starts,
          elementPlays: audioLog.elementPlays,
        };
      });
    /** Waits until exactly `count` cues have started in a running context and played to the end. */
    const expectCues = (count: number) =>
      expect
        .poll(async () => (await readAudio()).starts)
        .toEqual(Array.from({ length: count }, () => ({ state: 'running', ended: true })));

    await page.goto('/#/analysis');
    const board = page.getByRole('region', { name: 'Interactive chess board' });
    await expect(board.locator('cg-board')).toBeVisible();
    expect(await readAudio()).toEqual({
      stateAtLoad: 'suspended',
      contexts: [],
      starts: [],
      elementPlays: 0,
    });

    // A click that is not a move already unlocks audio, silently.
    await page.getByRole('heading', { level: 1, name: 'Analysis' }).click();
    await expect.poll(async () => (await readAudio()).contexts).toEqual(['running']);
    await expectCues(0);

    await playMove(board, 'e2', 'e4');
    await expectCues(1);
    await page.getByRole('button', { name: 'Previous move' }).click();
    await expectCues(2);
    await page.keyboard.press('ArrowRight');
    await expectCues(3);
    await page.getByRole('button', { name: 'Flip board' }).click();
    await expect(board).toHaveAttribute('data-orientation', 'black');
    await expectCues(3);

    await page.getByRole('button', { name: 'Mute sound effects' }).click();
    await expect(page.getByRole('button', { name: 'Enable sound effects' })).toBeVisible();
    await playMove(board, 'e7', 'e5', 'black');
    await expect(board).toHaveAttribute('data-fen', /^rnbqkbnr\/pppp1ppp\/8\/4p3\/4P3\//);
    await page.getByRole('button', { name: 'Previous move' }).click();
    await expect(board).toHaveAttribute('data-fen', /^rnbqkbnr\/pppppppp\/8\/8\/4P3\//);
    await expectCues(3);

    await page.getByRole('button', { name: 'Enable sound effects' }).click();
    await page.getByRole('button', { name: 'Next move' }).click();
    await expectCues(4);
    expect(await readAudio()).toMatchObject({ contexts: ['running'], elementPlays: 0 });
    expect(errors).toEqual([]);
  } finally {
    await browser.close();
  }
});

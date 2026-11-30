import { expect, test } from '@playwright/test';

test('runs real Stockfish WASM in a worker without cross-origin isolation and finds a mate in one', async ({
  page,
}) => {
  await page.goto('/#/analysis');
  await expect(page.getByRole('heading', { level: 1, name: 'Analysis' })).toBeVisible();

  // ADR-0002: the single-threaded build must work without COOP/COEP headers.
  expect(await page.evaluate(() => window.crossOriginIsolated)).toBe(false);

  const lines = page.getByRole('list', { name: 'Top 3 engine lines' });
  await expect(lines.getByRole('listitem')).toHaveCount(3, { timeout: 20_000 });

  // Scholar's-mate setup: White mates with Qxf7#.
  await page
    .getByLabel('Paste a PGN game or a FEN position')
    .fill('r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4');
  await page.getByRole('button', { name: 'Load' }).click();

  await expect(page.getByRole('meter', { name: 'Evaluation' })).toHaveAttribute(
    'aria-valuetext',
    /^M1 /,
    {
      timeout: 20_000,
    },
  );
  await expect(lines.getByRole('listitem').first()).toContainText('4. Qxf7#');
});

test('reviews a PGN with Stockfish, opens a Retry Drill and restores the saved review from the Hub', async ({
  page,
}) => {
  await page.goto('/#/analysis');
  expect(await page.evaluate(() => window.crossOriginIsolated)).toBe(false);
  await page
    .getByLabel('Paste a PGN game or a FEN position')
    .fill('[White "White Tester"]\n[Black "Black Tester"]\n\n1. f3 e5 2. g4 Qh4# 0-1');
  await page.getByRole('button', { name: 'Load' }).click();
  await page.getByRole('button', { name: 'Go to end' }).click();
  await page.getByRole('button', { name: 'Previous move' }).click();
  const lines = page.getByRole('list', { name: 'Top 3 engine lines' }).getByRole('listitem');
  await expect(lines.first()).toContainText('Qh4#', { timeout: 20_000 });
  await expect(lines).toHaveCount(3);
  await expect(page.getByRole('meter', { name: 'Evaluation' })).toHaveAttribute(
    'aria-valuetext',
    /^-M1 /,
  );
  // Load already auto-runs and saves the Game Review; wait for its summary instead of starting a duplicate.
  const summary = page.getByRole('region', { name: 'Game Review summary' });
  for (const side of ['White', 'Black']) {
    await expect(summary.getByLabel(`${side} accuracy`)).toHaveText(/^\d+\.\d%$/, {
      timeout: 25_000,
    });
  }
  const graph = page.getByRole('group', { name: 'Evaluation graph' });
  await expect(graph.getByRole('button')).toHaveCount(4);
  const blunder = graph.getByRole('button', { name: /g4 \(Blunder,/ });
  await graph.getByRole('button', { name: /Qh4#/ }).click();
  await blunder.click();
  await expect(blunder).toHaveAttribute('aria-current', 'step');
  await expect(page.getByLabel('Blunder', { exact: true }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Start Retry Drill' }).click();
  await expect(page.getByRole('heading', { name: 'Retry Drill', exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Training Hub', exact: true }).click();
  const saved = page.getByRole('button', { name: /Open Game Review.*White Tester.*Black Tester/ });
  await expect(saved).toContainText(/White \d+\.\d% · Black \d+\.\d%/);
  await page.reload();
  await saved.click();
  await expect(summary).toContainText('White Tester vs Black Tester');
  await expect(blunder).toBeVisible();
  await page.getByRole('button', { name: 'Training Hub', exact: true }).click();
  await page.getByRole('button', { name: /Retry Drill · \d+ left/ }).click();
  await expect(page.getByRole('heading', { name: 'Retry Drill', exact: true })).toBeVisible();
});

test('scores both sides in the calibrated Game Review range for Scholar’s Mate', async ({
  page,
}) => {
  const errors: string[] = [];
  await page.route('**/favicon.ico', (route) => route.fulfill({ status: 204 }));
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  await page.goto('/#/analysis');
  await page
    .getByLabel('Paste a PGN game or a FEN position')
    .fill('1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7# 1-0');
  await page.getByRole('button', { name: 'Load' }).click();

  const summary = page.getByRole('region', { name: 'Game Review summary' });
  const whiteAccuracy = summary.getByLabel('White accuracy');
  const blackAccuracy = summary.getByLabel('Black accuracy');
  await expect(whiteAccuracy).toHaveText(/^\d+\.\d%$/, { timeout: 25_000 });
  await expect(blackAccuracy).toHaveText(/^\d+\.\d%$/);
  const white = Number.parseFloat(await whiteAccuracy.innerText());
  const black = Number.parseFloat(await blackAccuracy.innerText());
  expect.soft(white).toBeGreaterThanOrEqual(84);
  expect.soft(white).toBeLessThanOrEqual(96);
  expect.soft(black).toBeGreaterThanOrEqual(19);
  expect.soft(black).toBeLessThanOrEqual(46);
  const graph = page.getByRole('group', { name: 'Evaluation graph' });
  await graph.getByRole('button', { name: /Nf6 \(Blunder,/ }).click();
  await expect(
    page
      .getByRole('region', { name: 'Interactive chess board' })
      .getByRole('img', { name: 'Blunder' }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test('fits Stockfish Move Classification badges, coordinates and Player Bars on desktop and mobile', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    const { url } = message.location();
    // Chromium requests a favicon that the app does not ship.
    if (message.type() === 'error' && !url.endsWith('/favicon.ico')) {
      errors.push(`${message.text()} ${url}`);
    }
  });

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/#/analysis');
  expect(await page.evaluate(() => window.crossOriginIsolated)).toBe(false);
  await page.getByRole('button', { name: 'Show square coordinates' }).click();
  const board = page.getByRole('region', { name: 'Interactive chess board' });
  await expect(board.locator('.square-coord')).toHaveCount(64);
  await expect(board.locator('coords.ranks coord')).toHaveCount(8);
  await expect(board.locator('coords.files coord')).toHaveCount(8);

  await page.getByLabel('Paste a PGN game or a FEN position').fill('1. f3 e5 2. g4 Qh4# 0-1');
  await page.getByRole('button', { name: 'Load' }).click();
  await page.getByRole('button', { name: 'Run Game Review' }).click();
  const graph = page.getByRole('group', { name: 'Evaluation graph' });
  await expect(graph.getByRole('button')).toHaveCount(4, { timeout: 25_000 });

  for (const width of [1280, 390]) {
    await test.step(`Check board layout at ${width}px`, async () => {
      if (width === 390) await page.setViewportSize({ width, height: 844 });
      const bars = page.locator('.player-bar');
      await expect(bars).toHaveCount(2);
      const stage = (await board.boundingBox())!;
      const evaluation = (await page.getByRole('meter', { name: 'Evaluation' }).boundingBox())!;
      const top = (await page.locator('.player-bar[data-position="top"]').boundingBox())!;
      const bottom = (await page.locator('.player-bar[data-position="bottom"]').boundingBox())!;
      const toolbar = (await page.getByRole('toolbar', { name: 'Board controls' }).boundingBox())!;

      for (const bar of [top, bottom]) {
        expect(Math.abs(bar.x - evaluation.x), 'Player Bar left edge').toBeLessThanOrEqual(2);
        expect(
          Math.abs(bar.x + bar.width - stage.x - stage.width),
          'Player Bar right edge',
        ).toBeLessThanOrEqual(2);
      }
      expect(Math.abs(evaluation.y - stage.y), 'Evaluation Bar top edge').toBeLessThanOrEqual(2);
      expect(
        Math.abs(evaluation.y + evaluation.height - stage.y - stage.height),
        'Evaluation Bar bottom edge',
      ).toBeLessThanOrEqual(2);
      expect(top.y + top.height).toBeLessThanOrEqual(stage.y);
      expect(bottom.y).toBeGreaterThanOrEqual(stage.y + stage.height);
      expect(bottom.y + bottom.height).toBeLessThanOrEqual(toolbar.y);
      if (width === 390) {
        const { scrollWidth, clientWidth } = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
        }));
        expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
      }
    });

    for (const side of ['white', 'black'] as const) {
      if ((await board.getAttribute('data-orientation')) !== side) {
        await page.getByRole('button', { name: 'Flip board' }).click();
      }
      await expect(board).toHaveAttribute('data-orientation', side);

      for (const [move, square, classification] of [
        [/g4 \(Blunder,/, 'g4', 'Blunder'],
        [/Qh4# \(Best,/, 'h4', 'Best'],
      ] as const) {
        await test.step(`Check ${square} as ${side} at ${width}px`, async () => {
          await graph.getByRole('button', { name: move }).click();
          const badge = board.getByRole('img', { name: classification, exact: true });
          await expect(badge).toBeVisible();
          await expect(badge).toHaveAttribute('data-square', square);

          const geometry = await board.evaluate(
            (stage, { square, side }) => {
              const surface = stage.querySelector('cg-board')!.getBoundingClientRect();
              const width = surface.width / 8;
              const height = surface.height / 8;
              const files = side === 'white' ? 'abcdefgh' : 'hgfedcba';
              const ranks = side === 'white' ? '87654321' : '12345678';
              const cornerFile = files.charAt(0);
              const cornerRank = ranks.charAt(7);
              const corner = `${cornerFile}${cornerRank}`;
              const sqFile = square.charAt(0);
              const sqRank = square.charAt(1);
              const badge = stage
                .querySelector('.board-classification-badge')!
                .getBoundingClientRect();
              const coordinates = [...stage.querySelectorAll('.square-coord, coords coord')].map(
                (element) => {
                  const range = document.createRange();
                  range.selectNodeContents(element);
                  return { element, box: range.getBoundingClientRect() };
                },
              );
              const labelBox = (selector: string, text: string) =>
                coordinates.find(
                  ({ element }) =>
                    element.matches(selector) && element.textContent?.toLowerCase() === text,
                )!.box;
              const quadrant = (box: DOMRect, file: string, rank: string) => {
                const x = box.left + box.width / 2 - surface.left - files.indexOf(file) * width;
                const y = box.top + box.height / 2 - surface.top - ranks.indexOf(rank) * height;
                if (x <= 0 || x >= width || y <= 0 || y >= height) return 'outside square';
                return `${y < height / 2 ? 'top' : 'bottom'}-${x < width / 2 ? 'left' : 'right'}`;
              };
              const stageBox = stage.getBoundingClientRect();
              const boxes = [
                { text: 'Move Classification badge', box: badge },
                ...coordinates.map(({ element, box }) => ({ text: element.textContent, box })),
              ];
              const overlaps = boxes.flatMap(({ text, box }, index) =>
                boxes
                  .slice(index + 1)
                  .filter(
                    ({ box: other }) =>
                      box.left < other.right &&
                      box.right > other.left &&
                      box.top < other.bottom &&
                      box.bottom > other.top,
                  )
                  .map(({ text: other }) => `${text} overlaps ${other}`),
              );

              return {
                squareCoord: quadrant(labelBox('.square-coord', square), sqFile, sqRank),
                cornerCoord: quadrant(labelBox('.square-coord', corner), cornerFile, cornerRank),
                badge: quadrant(badge, sqFile, sqRank),
                rank: quadrant(labelBox('coords.ranks coord', cornerRank), cornerFile, cornerRank),
                file: quadrant(labelBox('coords.files coord', cornerFile), cornerFile, cornerRank),
                badgeInsideStage:
                  badge.left > stageBox.left &&
                  badge.right < stageBox.right &&
                  badge.top > stageBox.top &&
                  badge.bottom < stageBox.bottom,
                overlaps,
              };
            },
            { square, side },
          );

          expect(geometry).toEqual({
            squareCoord: 'top-left',
            cornerCoord: 'top-left',
            badge: 'top-right',
            rank: 'bottom-left',
            file: 'bottom-right',
            badgeInsideStage: true,
            overlaps: [],
          });
        });
      }
    }
  }

  expect(errors).toEqual([]);
});

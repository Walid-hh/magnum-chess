import { expect, test, type Page } from '@playwright/test';

async function openAppearance(page: Page) {
  await page.getByRole('button', { name: 'Appearance', exact: true }).click();
  return page.getByRole('dialog', { name: 'Appearance' });
}

test('loads self-hosted fonts and switches every appearance option without remote requests', async ({
  page,
}) => {
  const remoteRequests: string[] = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (
      ['http:', 'https:'].includes(url.protocol) &&
      !['localhost', '127.0.0.1'].includes(url.hostname)
    ) {
      remoteRequests.push(url.href);
    }
  });

  await page.goto('/');
  await page.getByRole('button', { name: 'Analysis', exact: true }).click();
  const board = page.getByRole('region', { name: 'Interactive chess board' });
  await expect(board).toBeVisible();
  const appearance = await openAppearance(page);
  const pieces = board.locator('cg-board > piece:not(.ghost)');
  await expect(pieces).toHaveCount(32);

  const spriteSets = new Set<string>();
  for (const [group, attribute, options] of [
    [
      'App Theme',
      'data-app-theme',
      [
        ['Atelier Brass', 'atelier-brass'],
        ['Obsidian Slate', 'obsidian-slate'],
        ['Tournament Club', 'tournament-club'],
        ['Atelier Indigo', 'atelier-indigo'],
      ],
    ],
    [
      'Board Theme',
      'data-board-theme',
      [
        ['Royal Plum', 'royal-plum'],
        ['Tournament Green', 'tournament-green'],
        ['Slate Blue', 'slate-blue'],
        ['Charcoal Marble', 'charcoal-marble'],
        ['Walnut', 'walnut'],
      ],
    ],
    [
      'Piece Set',
      'data-piece-set',
      [
        ['Atelier', 'atelier'],
        ['Modern', 'modern'],
        ['Classic', 'classic'],
      ],
    ],
  ] as const) {
    const picker = appearance.getByRole('group', { name: group, exact: true });
    for (const [label, id] of options) {
      await picker.getByRole('button', { name: label, exact: true }).click();
      await expect(page.locator('html')).toHaveAttribute(attribute, id);

      if (group === 'Piece Set') {
        // Decode the sprites actually used by the board, including CSS background images.
        const sprites = await pieces.evaluateAll(async (pieces) => {
          const backgrounds = new Set(
            pieces.map((piece) => getComputedStyle(piece).backgroundImage),
          );
          for (const background of backgrounds) {
            const url = /^url\("(.*)"\)$/.exec(background)?.[1];
            if (!url) throw new Error(`Missing piece sprite: ${background}`);
            const sprite = new Image();
            sprite.src = url;
            await sprite.decode();
          }
          return [...backgrounds].sort();
        });
        spriteSets.add(JSON.stringify(sprites));
      }
    }
  }

  expect(spriteSets.size).toBe(3);
  const loadedFonts = await page.evaluate(async () => {
    await document.fonts.ready;
    return [
      ...new Set(
        [...document.fonts]
          .filter((face) => face.status === 'loaded')
          .map((face) => face.family.replace(/['"]/g, '')),
      ),
    ];
  });
  expect(loadedFonts).toEqual(expect.arrayContaining(['Newsreader', 'Inter', 'JetBrains Mono']));
  expect(remoteRequests).toEqual([]);
});

test('restores custom appearance before app startup and persists resetting the Board Theme', async ({
  page,
}) => {
  await page.addInitScript(() => {
    // The parser reaches the mount point after the inline head script and before the app module.
    const observer = new MutationObserver(() => {
      if (!document.getElementById('root')) return;
      performance.mark('appearance-before-app', {
        detail: { ...document.documentElement.dataset },
      });
      observer.disconnect();
    });
    observer.observe(document, { childList: true, subtree: true });
  });

  await page.goto('/');
  const appearance = await openAppearance(page);
  for (const name of ['Obsidian Slate', 'Light', 'Royal Plum', 'Modern']) {
    await appearance.getByRole('button', { name, exact: true }).click();
  }

  const expectAppearance = async (boardTheme: string) => {
    const expected = { theme: 'light', appTheme: 'obsidian-slate', boardTheme, pieceSet: 'modern' };
    for (const [attribute, value] of Object.entries({
      'data-theme': expected.theme,
      'data-app-theme': expected.appTheme,
      'data-board-theme': expected.boardTheme,
      'data-piece-set': expected.pieceSet,
    })) {
      await expect(page.locator('html')).toHaveAttribute(attribute, value);
    }
    return expected;
  };

  const reloadWithAppearance = async (boardTheme: string) => {
    await page.reload();
    const beforeApp = await page.evaluate(() =>
      performance
        .getEntriesByName('appearance-before-app', 'mark')
        .map((entry) => (entry as PerformanceMark).detail),
    );
    expect(beforeApp).toEqual([expect.objectContaining(await expectAppearance(boardTheme))]);
  };

  await expectAppearance('royal-plum');
  await reloadWithAppearance('royal-plum');

  await openAppearance(page);
  await appearance.getByRole('button', { name: 'Reset to Slate Blue' }).click();
  await expect(appearance.getByRole('button', { name: /^Reset to / })).toHaveCount(0);
  await expectAppearance('slate-blue');
  await reloadWithAppearance('slate-blue');

  await openAppearance(page);
  await expect(appearance.getByRole('button', { name: /^Reset to / })).toHaveCount(0);
  await appearance.getByRole('button', { name: 'Tournament Club', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-board-theme', 'tournament-green');
});

test('auto-collapses the desktop rail and remembers an explicit expansion', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 900 });
  await page.goto('/');
  const rail = page.getByRole('complementary').filter({
    has: page.getByRole('navigation', { name: 'Workspaces', exact: true }),
  });
  const expand = rail.getByRole('button', { name: 'Expand sidebar' });
  const collapse = rail.getByRole('button', { name: 'Collapse sidebar' });
  await expect(expand).toBeVisible();
  await expect(rail).toHaveCSS('width', '64px');

  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(collapse).toBeVisible();
  await expect(rail).toHaveCSS('width', '224px');

  await page.setViewportSize({ width: 1024, height: 900 });
  await expand.click();
  await expect(collapse).toBeVisible();
  await expect(rail).toHaveCSS('width', '224px');

  await page.reload();
  await expect(collapse).toBeVisible();
  await expect(rail).toHaveCSS('width', '224px');
});

test('fits the mobile shell and the Analysis Evaluation Bar at 390px', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  // Fix a wide score at the UCI boundary so the geometry check is independent of search timing.
  await page.route('**/stockfish/stockfish-18-lite-single.js', (route) =>
    route.fulfill({
      contentType: 'application/javascript',
      body: `
        self.onmessage = ({ data }) => {
          if (data === 'uci') self.postMessage('uciok');
          if (data === 'isready') self.postMessage('readyok');
          if (data.startsWith('go ')) {
            self.postMessage('info depth 18 multipv 1 score cp -1240 pv e2e4');
            self.postMessage('bestmove e2e4');
          }
        };
      `,
    }),
  );
  await page.goto('/');
  const topBar = page.getByRole('banner');
  await expect(topBar).toHaveCSS('height', '48px');

  const bottomBar = page.getByRole('navigation', { name: 'Mobile workspaces' });
  await expect(bottomBar).toHaveCSS('position', 'fixed');
  await expect(bottomBar).toHaveCSS('height', '58px');
  await expect(bottomBar.getByRole('button')).toHaveText([
    'Hub',
    'Analysis',
    'Openings',
    'Mates',
    'Puzzles',
    'Bots',
  ]);

  const hasNoHorizontalOverflow = (element: Element) => element.scrollWidth <= element.clientWidth;
  await expect.poll(() => bottomBar.evaluate(hasNoHorizontalOverflow)).toBe(true);
  await expect.poll(() => page.locator('html').evaluate(hasNoHorizontalOverflow)).toBe(true);

  await bottomBar.getByRole('button', { name: 'Analysis', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Analysis' })).toBeVisible();

  await topBar.getByRole('button', { name: 'Appearance', exact: true }).click();
  const appearance = page.getByRole('dialog', { name: 'Appearance' });
  await expect(appearance).toBeVisible();
  const popoverGeometry = await appearance.evaluate((dialog) => {
    const tabbar = document.querySelector('.magnum-tabbar')!;
    const boards = dialog.querySelector('.appearance-boards')!;
    const dialogStyle = getComputedStyle(dialog);
    const tabbarStyle = getComputedStyle(tabbar);
    const boardColumns = getComputedStyle(boards).gridTemplateColumns.split(' ').filter(Boolean);
    return {
      isBodyChild: dialog.parentElement === document.body,
      dialogZ: Number(dialogStyle.zIndex),
      tabbarZ: Number(tabbarStyle.zIndex),
      boardColumnCount: boardColumns.length,
      overflows: dialog.scrollWidth > dialog.clientWidth,
    };
  });
  expect(popoverGeometry).toEqual({
    isBodyChild: true,
    dialogZ: expect.any(Number),
    tabbarZ: expect.any(Number),
    boardColumnCount: 3,
    overflows: false,
  });
  expect(popoverGeometry.dialogZ).toBeGreaterThan(popoverGeometry.tabbarZ);
  await appearance.getByRole('button', { name: 'Close Appearance' }).click();

  const meter = page.getByRole('meter', { name: 'Evaluation' });
  const score = meter.getByText('-12.40', { exact: true });
  await expect(score).toBeVisible();
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await expect.poll(() => meter.evaluate(hasNoHorizontalOverflow)).toBe(true);
  const { left, right } = await score.evaluate((label) => {
    const range = document.createRange();
    range.selectNodeContents(label);
    const text = range.getBoundingClientRect();
    const bar = label.closest('[role="meter"]')!;
    const innerLeft = bar.getBoundingClientRect().left + bar.clientLeft;
    return { left: text.left - innerLeft, right: innerLeft + bar.clientWidth - text.right };
  });
  expect(left).toBeGreaterThanOrEqual(0);
  expect(right).toBeGreaterThanOrEqual(0);

  // Verify Opening Course reference-card flush tab dividers (`p-0` over `@layer components`) and 390px 2×2 tabs.
  await bottomBar.getByRole('button', { name: 'Openings', exact: true }).click();
  await page
    .getByRole('article', { name: 'Italian Game' })
    .getByRole('button', { name: /open opening course/i })
    .click();
  const refTabs = page.locator('.ref-tabs').first();
  await expect(refTabs).toBeVisible();
  const refTabGeometry = await refTabs.evaluate((tabs) => {
    const card = tabs.closest('.surface-card')!;
    const cardStyle = getComputedStyle(card);
    const cardRect = card.getBoundingClientRect();
    const tabsRect = tabs.getBoundingClientRect();
    const columns = getComputedStyle(tabs).gridTemplateColumns.split(' ').filter(Boolean).length;
    return {
      cardPaddingTop: parseFloat(cardStyle.paddingTop),
      cardPaddingLeft: parseFloat(cardStyle.paddingLeft),
      insetLeft: Math.round(tabsRect.left - (cardRect.left + card.clientLeft)),
      columns,
      overflows: tabs.scrollWidth > tabs.clientWidth,
    };
  });
  expect(refTabGeometry).toEqual({
    cardPaddingTop: 0,
    cardPaddingLeft: 0,
    insetLeft: 0,
    columns: 2,
    overflows: false,
  });
});

import { expect, test } from '@playwright/test';
import { playMove } from './board';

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

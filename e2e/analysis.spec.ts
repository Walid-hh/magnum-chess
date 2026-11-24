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
  await page.getByRole('button', { name: 'Run Game Review' }).click();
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

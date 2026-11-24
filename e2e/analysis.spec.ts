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

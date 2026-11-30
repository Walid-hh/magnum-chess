import { expect, test } from '@playwright/test';

test('boots SPA, switches workspaces, persists light theme across reload, and renders interactive board', async ({
  page,
}) => {
  await page.goto('/');

  // Dark-first default on Training Hub
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('heading', { level: 1, name: 'Training Hub' })).toBeVisible();

  await expect(page.getByRole('region', { name: 'Opening Courses' })).toContainText(
    '16 Opening Courses',
  );
  await expect(page.getByText(/^No Puzzles attempted yet/)).toBeVisible();
  await expect(page.getByText(/^No Game Reviews yet/)).toBeVisible();

  // Switch theme to light and verify persistence across reload
  await page.getByRole('button', { name: /switch to (light|dark) mode/i }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

  // Switch across all workspaces
  const nav = page.getByRole('navigation', { name: /workspaces/i });
  await nav.getByRole('button', { name: 'Openings' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Opening Catalog' })).toBeVisible();

  await nav.getByRole('button', { name: 'Puzzles' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Puzzles' })).toBeVisible();

  await nav.getByRole('button', { name: 'Bots' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Bots' })).toBeVisible();

  // Navigate to Analysis and verify interactive Chessground board + controls
  await nav.getByRole('button', { name: 'Analysis' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Analysis' })).toBeVisible();
  const board = page.getByRole('region', { name: 'Interactive chess board' });
  await expect(board).toBeVisible();
  await expect(board.locator('cg-board')).toBeVisible();

  // Flip board and toggle coordinates
  await expect(board).toHaveAttribute('data-orientation', 'white');
  await page.getByRole('button', { name: /flip board/i }).click();
  await expect(board).toHaveAttribute('data-orientation', 'black');

  await page.getByRole('button', { name: /hide coordinates/i }).click();
  await expect(board).toHaveAttribute('data-coordinates', 'off');
});

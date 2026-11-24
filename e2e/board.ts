import { expect, type Locator } from '@playwright/test';

export async function playMove(board: Locator, from: string, to: string, side = 'white') {
  const surface = board.locator('cg-board');
  await expect(surface).toBeVisible();
  await surface.scrollIntoViewIfNeeded();
  const box = await surface.boundingBox();
  if (!box) throw new Error('Chessground board has no bounds');

  for (const square of [from, to]) {
    const file = square.charCodeAt(0) - 'a'.charCodeAt(0);
    const rank = 8 - Number(square[1]);
    const column = side === 'white' ? file : 7 - file;
    const row = side === 'white' ? rank : 7 - rank;
    await surface.click({
      position: { x: ((column + 0.5) * box.width) / 8, y: ((row + 0.5) * box.height) / 8 },
    });
    if (square === from) await expect(surface.locator('square.selected')).toBeVisible();
  }
}

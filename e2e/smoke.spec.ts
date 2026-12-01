import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { expect, test } from '@playwright/test';
import { preview } from 'vite';
import { playMove } from './board';

test('boots SPA, switches workspaces, persists light theme across reload, and renders interactive board', async ({
  page,
}) => {
  await page.goto('/');

  // Dark-first default on Training Hub
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('heading', { level: 1, name: 'Training Hub' })).toBeVisible();

  await expect(page.getByRole('region', { name: 'Opening Courses' })).toContainText(
    /[1-9]\d* Opening Courses/,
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

test('reloads offline from the Service Worker and runs Stockfish in Analysis and Bots', async ({
  page,
  context,
}) => {
  test.setTimeout(90_000);
  // The Service Worker only ships in production builds, so this test serves its own.
  const outDir = await fs.mkdtemp(path.join(os.tmpdir(), 'magnum-offline-'));
  await promisify(execFile)(
    process.execPath,
    ['node_modules/vite/bin/vite.js', 'build', '--outDir', outDir, '--emptyOutDir'],
    { env: { ...process.env, NODE_ENV: 'production' } },
  );
  const server = await preview({
    build: { outDir },
    preview: { host: '127.0.0.1', port: 0 },
  });
  // `vite preview` is a plain HTTP server; Vite's type also allows HTTP/2.
  const httpServer = server.httpServer as Server;
  const origin = `http://127.0.0.1:${(httpServer.address() as AddressInfo).port}`;
  const stopServer = () => {
    httpServer.closeAllConnections();
    return new Promise((resolve) => httpServer.close(resolve));
  };

  try {
    const errors: string[] = [];
    const remoteRequests: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(`${message.text()} ${message.location().url}`);
    });
    context.on('request', (request) => {
      const url = new URL(request.url());
      if (url.protocol.startsWith('http') && url.origin !== origin) remoteRequests.push(url.href);
    });

    await page.goto(origin);
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
    const rail = page.getByRole('complementary');
    await expect(rail.getByText('Offline ready')).toBeVisible();

    // No server, no network and no HTTP cache: only the Service Worker can answer from here on.
    await stopServer();
    await context.setOffline(true);
    const devtools = await context.newCDPSession(page);
    await devtools.send('Network.clearBrowserCache');

    await page.reload();
    await expect(page.getByRole('heading', { level: 1, name: 'Training Hub' })).toBeVisible();
    await expect(rail.getByText('Offline ready')).toBeVisible();

    // Neither workspace nor Stockfish was loaded while online.
    const nav = page.getByRole('navigation', { name: 'Workspaces' });
    await nav.getByRole('button', { name: 'Analysis' }).click();
    await expect(
      page.getByRole('list', { name: /engine lines/ }).getByRole('button', { name: /^Line 1:/ }),
    ).toBeVisible({ timeout: 30_000 });

    await nav.getByRole('button', { name: 'Bots' }).click();
    await page.getByRole('button', { name: /^Start Match vs\./ }).click();
    await playMove(page.getByRole('region', { name: 'Bot game board' }), 'e2', 'e4');
    await expect(
      page.getByRole('list', { name: 'Move list' }).getByRole('listitem').first(),
    ).toHaveText(/^1\. e4 \S+$/, { timeout: 30_000 });

    expect(errors).toEqual([]);
    expect(remoteRequests).toEqual([]);
  } finally {
    if (httpServer.listening) await stopServer();
    await fs.rm(outDir, { recursive: true, force: true });
  }
});

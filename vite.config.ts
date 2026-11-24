import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const rootDir = path.dirname(fileURLToPath(import.meta.url));

/** Single-threaded lite Stockfish build (ADR-0002): runs in a plain Web Worker, no COOP/COEP headers needed. */
const STOCKFISH_FILES = [
  'bin/stockfish-18-lite-single.js',
  'bin/stockfish-18-lite-single.wasm',
  'Copying.txt',
];

/**
 * Copy the Stockfish worker script + WASM from node_modules into `public/stockfish/` so Vite serves
 * them as static files in dev and copies them into `dist/` on build. The worker resolves its WASM
 * next to its own URL, so both files must sit in the same folder. `public/stockfish/` is gitignored.
 */
function stockfishAssets(): Plugin {
  return {
    name: 'magnum-stockfish-assets',
    // Vite must see the public directory when it resolves its config on a clean checkout.
    config() {
      const sourceDir = path.join(rootDir, 'node_modules', 'stockfish');
      const targetDir = path.join(rootDir, 'public', 'stockfish');
      fs.mkdirSync(targetDir, { recursive: true });
      for (const file of STOCKFISH_FILES) {
        const source = path.join(sourceDir, file);
        const target = path.join(targetDir, path.basename(file));
        const sourceStat = fs.statSync(source);
        const targetStat = fs.existsSync(target) ? fs.statSync(target) : null;
        if (
          !targetStat ||
          targetStat.size !== sourceStat.size ||
          targetStat.mtimeMs < sourceStat.mtimeMs
        ) {
          fs.copyFileSync(source, target);
        }
      }
    },
  };
}

export default defineConfig({
  plugins: [stockfishAssets(), react(), tailwindcss()],
});

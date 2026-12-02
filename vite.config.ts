import { createHash } from 'node:crypto';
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

/** Public static assets precached alongside the Vite bundle so offline & installed PWAs work completely. */
const OFFLINE_PUBLIC_URLS = [
  'stockfish/stockfish-18-lite-single.js',
  'stockfish/stockfish-18-lite-single.wasm',
  'stockfish/Copying.txt',
  'manifest.webmanifest',
  'icon-192.png',
  'icon-512.png',
  'icon-maskable-512.png',
  'apple-touch-icon.png',
];

/** Emitted bundle files that are host-only metadata and must never be precached by the Service Worker. */
const SW_PRECACHE_EXCLUDE = new Set(['_headers', 'sw.js']);

interface RuntimePackageJson {
  name: string;
  version: string;
  license?: string;
  homepage?: string;
  repository?: string | { url?: string };
  dependencies?: Record<string, string>;
}

function normalizeRepoUrl(repo: RuntimePackageJson['repository']): string | undefined {
  const raw = typeof repo === 'string' ? repo : repo?.url;
  if (!raw) return undefined;
  return raw
    .replace(/^git\+/, '')
    .replace(/^git:\/\//, 'https://')
    .replace(/\.git$/, '');
}

/**
 * Assemble `THIRD_PARTY_LICENSES.txt` directly from installed runtime packages in `node_modules`
 * (ADR-0008), so versions and verbatim texts stay in sync with every build.
 */
function buildThirdPartyLicensesText(): string {
  const rootPkg = JSON.parse(
    fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'),
  ) as RuntimePackageJson;

  const seen = new Set<string>();
  const queue = Object.keys(rootPkg.dependencies ?? {});
  while (queue.length > 0) {
    const dep = queue.shift()!;
    if (seen.has(dep)) continue;
    seen.add(dep);
    const depPkg = JSON.parse(
      fs.readFileSync(path.join(rootDir, 'node_modules', dep, 'package.json'), 'utf8'),
    ) as RuntimePackageJson;
    for (const transitive of Object.keys(depPkg.dependencies ?? {})) {
      if (!seen.has(transitive)) queue.push(transitive);
    }
  }

  const sections: string[] = [
    [
      'Magnum-Chess — Third-Party Software & Asset Notices',
      '===================================================',
      '',
      'Magnum-Chess is licensed under the GNU General Public License v3.0 or later (GPL-3.0-or-later).',
      'Copyright (C) Walid. Source: https://github.com/Walid-hh/magnum-chess',
      '',
      'Bundled datasets & artwork:',
      '- Tactical Puzzles: derived from the Lichess Puzzle Database (CC0-1.0, https://database.lichess.org/#puzzles).',
      '- Classic (cburnett) piece set: redistributed via Chessground (originally by Colin M.L. Burnett).',
    ].join('\n'),
  ];

  for (const name of [...seen].sort()) {
    const dir = path.join(rootDir, 'node_modules', name);
    const pkg = JSON.parse(
      fs.readFileSync(path.join(dir, 'package.json'), 'utf8'),
    ) as RuntimePackageJson;
    const licenseFile = fs
      .readdirSync(dir)
      .find((entry) => /^(license|copying)(\.(txt|md))?$/i.test(entry));
    if (!licenseFile) {
      throw new Error(`Missing license file for runtime dependency "${name}" in ${dir}`);
    }
    const licenseText = fs
      .readFileSync(path.join(dir, licenseFile), 'utf8')
      .replace(/\r\n/g, '\n')
      .trim();
    const sourceUrl = normalizeRepoUrl(pkg.repository) ?? pkg.homepage;
    const header = [
      '--------------------------------------------------------------------------------',
      `${pkg.name}@${pkg.version}`,
      `License: ${pkg.license ?? 'Unknown'}`,
      ...(sourceUrl ? [`Source: ${sourceUrl}`] : []),
      '--------------------------------------------------------------------------------',
    ].join('\n');
    sections.push(`${header}\n\n${licenseText}`);
  }

  return `${sections.join('\n\n')}\n`;
}

/** Emits `dist/THIRD_PARTY_LICENSES.txt` on build and serves it in dev. */
function magnumThirdPartyLicenses(): Plugin {
  return {
    name: 'magnum-third-party-licenses',
    configureServer(server) {
      server.middlewares.use('/THIRD_PARTY_LICENSES.txt', (_req, res) => {
        res.setHeader('Content-Type', 'text/plain; charset=utf-8');
        res.end(buildThirdPartyLicensesText());
      });
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'THIRD_PARTY_LICENSES.txt',
        source: buildThirdPartyLicensesText(),
      });
    },
  };
}

/** Extract SHA-256 CSP hashes for every inline `<script>` block in built HTML (ADR-0003, ADR-0007). */
function computeInlineScriptHashes(html: string): string[] {
  const hashes: string[] = [];
  const pattern = /<script(?![^>]*\bsrc\s*=)[^>]*>([\s\S]*?)<\/script>/gi;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(html)) !== null) {
    const body = match[1] ?? '';
    if (body.length === 0) continue;
    const digest = createHash('sha256').update(body, 'utf8').digest('base64');
    hashes.push(`'sha256-${digest}'`);
  }
  return hashes;
}

/** Build Cloudflare Pages `_headers` with caching, security headers, and build-hashed CSP (ADR-0007). */
function buildCloudflareHeaders(html: string, isPreview: boolean): string {
  const scriptHashes = computeInlineScriptHashes(html);
  if (scriptHashes.length === 0) {
    throw new Error(
      'Expected inline appearance bootstrap script in index.html when generating CSP',
    );
  }

  const csp = [
    "default-src 'self'",
    `script-src 'self' ${scriptHashes.join(' ')} 'wasm-unsafe-eval'`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https://*.chesscomfiles.com https://www.chess.com https://chess.com",
    "font-src 'self'",
    "connect-src 'self' https://api.chess.com https://lichess.org",
    "worker-src 'self'",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "frame-ancestors 'none'",
    "form-action 'self'",
  ].join('; ');

  const globalHeaders = [
    `  Content-Security-Policy: ${csp}`,
    '  X-Content-Type-Options: nosniff',
    '  Referrer-Policy: strict-origin-when-cross-origin',
    '  X-Frame-Options: DENY',
    '  Permissions-Policy: camera=(), microphone=(), geolocation=()',
    ...(isPreview ? ['  X-Robots-Tag: noindex'] : []),
  ];

  return [
    '# Generated by magnumCloudflareHeaders() in vite.config.ts (ADR-0007).',
    '/*',
    ...globalHeaders,
    '',
    '/',
    '  Cache-Control: no-cache',
    '',
    '/index.html',
    '  Cache-Control: no-cache',
    '',
    '/sw.js',
    '  Cache-Control: no-cache',
    '',
    '/manifest.webmanifest',
    '  Cache-Control: no-cache',
    '',
    '/assets/*',
    '  Cache-Control: public, max-age=31536000, immutable',
    '',
    '/stockfish/*',
    '  Cache-Control: public, max-age=86400',
    '',
    '/THIRD_PARTY_LICENSES.txt',
    '  Cache-Control: public, max-age=86400',
    '',
  ].join('\n');
}

/** Emits `dist/_headers` for Cloudflare Pages with exact inline-script CSP hashes. */
function magnumCloudflareHeaders(): Plugin {
  return {
    name: 'magnum-cloudflare-headers',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const indexAsset = bundle['index.html'];
      if (!indexAsset || indexAsset.type !== 'asset' || typeof indexAsset.source !== 'string') {
        throw new Error('Expected built index.html asset when generating Cloudflare _headers');
      }
      const isPreview = process.env.MAGNUM_DEPLOY_ENV === 'preview';
      this.emitFile({
        type: 'asset',
        fileName: '_headers',
        source: buildCloudflareHeaders(indexAsset.source, isPreview),
      });
    },
  };
}

/** The Service Worker shipped as `dist/sw.js`. URLs are relative to its own location. */
function serviceWorkerSource(cacheName: string, precacheUrls: readonly string[]): string {
  return `// Generated by magnumOfflineServiceWorker() in vite.config.ts.
const CACHE_PREFIX = 'magnum-chess-';
const CACHE_NAME = ${JSON.stringify(cacheName)};
const PRECACHE_URLS = ${JSON.stringify(precacheUrls, null, 2)};

async function stripRedirect(response) {
  if (!response.redirected) return response;
  const body = await response.arrayBuffer();
  return new Response(body, {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
  });
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      // 'reload' skips the HTTP cache so unhashed files are never precached stale, and
      // stripRedirect guarantees cached responses never carry redirected=true (which Chromium
      // rejects on navigate requests when a host like Cloudflare Pages redirects /index.html -> /).
      await Promise.all(
        PRECACHE_URLS.map(async (url) => {
          const request = new Request(url, { cache: 'reload' });
          const response = await fetch(request);
          if (!response.ok) {
            throw new Error(\`Precache failed for \${url}: HTTP \${response.status}\`);
          }
          await cache.put(request, await stripRedirect(response));
        }),
      );
      // Claim immediately on first install (or when no controlled app window is open),
      // while letting normal upgrades wait so open tabs keep matching their loaded lazy chunks.
      const windowClients = await self.clients.matchAll({ type: 'window' });
      if (!self.registration.active || windowClients.length === 0) {
        await self.skipWaiting();
      }
    })(),
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    void self.skipWaiting();
  }
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) {
        if (name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME) await caches.delete(name);
      }
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  // Cross-origin calls (Chess.com, Lichess) always go straight to the network.
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    // Cache-first on canonical './', so this worker's HTML always matches the lazy chunks it
    // precached without serving a host-redirected '/index.html' response.
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        const shell = await cache.match('./', { ignoreVary: true });
        return shell ? stripRedirect(shell) : fetch(request);
      })(),
    );
    return;
  }

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      // Vary is ignored: module scripts send an Origin header that the precache requests did not.
      const cached = await cache.match(request, { ignoreVary: true });
      if (cached) return cached;
      const response = await fetch(request);
      if (response.status === 200) {
        const clean = await stripRedirect(response.clone());
        event.waitUntil(cache.put(request, clean).catch(() => {}));
      }
      return response;
    })(),
  );
});
`;
}

/**
 * Emits `sw.js` on `vite build`: it precaches the app shell (HTML and every bundle asset) plus
 * Stockfish, PWA assets, and license notices under a cache name hashed from their contents.
 */
function magnumOfflineServiceWorker(): Plugin {
  return {
    name: 'magnum-offline-service-worker',
    apply: 'build',
    // After Vite's HTML plugin, so index.html is already part of the bundle.
    enforce: 'post',
    generateBundle(_options, bundle) {
      const files = new Map<string, string | Uint8Array>();
      for (const output of Object.values(bundle)) {
        if (SW_PRECACHE_EXCLUDE.has(output.fileName)) continue;
        files.set(output.fileName, output.type === 'chunk' ? output.code : output.source);
      }
      for (const url of OFFLINE_PUBLIC_URLS) {
        files.set(url, fs.readFileSync(path.join(rootDir, 'public', url)));
      }
      const hashedUrls = [...files.keys()].sort();
      // Precache './' instead of 'index.html' because static hosts like Cloudflare Pages
      // 308-redirect '/index.html' -> '/'. Still hash 'index.html' so HTML edits bust the cache.
      const precacheUrls = ['./', ...hashedUrls.filter((url) => url !== 'index.html')];
      // The worker's own source is hashed too, so a change to its logic also renews the cache.
      const hash = createHash('sha256').update(serviceWorkerSource('', precacheUrls));
      for (const url of hashedUrls) hash.update(files.get(url)!);
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: serviceWorkerSource(
          `magnum-chess-${hash.digest('hex').slice(0, 12)}`,
          precacheUrls,
        ),
      });
    },
  };
}

export default defineConfig({
  plugins: [
    stockfishAssets(),
    magnumThirdPartyLicenses(),
    react(),
    tailwindcss(),
    magnumCloudflareHeaders(),
    magnumOfflineServiceWorker(),
  ],
});

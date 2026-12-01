import { useEffect, useSyncExternalStore } from 'react';

/**
 * `ready` means a Service Worker controls this page, so the app shell and Stockfish are cached.
 * `caching` means that worker is still installing; `online-only` means neither.
 */
export type OfflineReadiness = 'ready' | 'caching' | 'online-only';

let registrationStarted = false;
let installing = false;
let cacheVerified = true;
/** The app shell and the engine binary: without either, the app cannot run offline. */
const OFFLINE_PROBE_PATHS = ['index.html', 'stockfish/stockfish-18-lite-single.wasm'];
const listeners = new Set<() => void>();

/** `undefined` in browsers without Service Workers, including insecure (plain HTTP) origins. */
function serviceWorkers(): ServiceWorkerContainer | undefined {
  return typeof navigator === 'undefined'
    ? undefined
    : (navigator as Partial<Navigator>).serviceWorker;
}

function notifyListeners(): void {
  listeners.forEach((listener) => listener());
}

function setInstalling(next: boolean): void {
  installing = next;
  notifyListeners();
}

function setCacheVerified(next: boolean): void {
  if (next === cacheVerified) return;
  cacheVerified = next;
  notifyListeners();
}

/**
 * Confirm that the app shell and Stockfish are still in Cache Storage so we do not claim
 * `Offline ready` if the user cleared site caches while a controller remained active.
 */
function verifyOfflineCache(): void {
  if (!serviceWorkers()?.controller || typeof caches === 'undefined') return;
  const base = new URL(import.meta.env.BASE_URL, window.location.href);
  void Promise.all(
    OFFLINE_PROBE_PATHS.map((path) => caches.match(new URL(path, base).href, { ignoreVary: true })),
  ).then(
    (responses) => setCacheVerified(responses.every(Boolean)),
    () => setCacheVerified(false),
  );
}

/** Registers the production Service Worker (`sw.js`, emitted by vite.config.ts) once. */
function registerOfflineServiceWorker(): void {
  const container = serviceWorkers();
  if (!import.meta.env.PROD || !container || registrationStarted) return;
  registrationStarted = true;
  setInstalling(true);

  const register = () => {
    container.register(`${import.meta.env.BASE_URL}sw.js`).then(
      (registration) => {
        // A waiting upgrade is not installing: it stays `installed` while any tab is open.
        const worker = registration.installing;
        // Already installed: either it controls the page, or this load bypassed it.
        if (!worker) return setInstalling(false);
        worker.addEventListener('statechange', () => {
          // `redundant` is a failed install, e.g. the connection dropped while precaching.
          // `installed` beside an active worker is an upgrade that will now wait.
          if (
            worker.state === 'activated' ||
            worker.state === 'redundant' ||
            (worker.state === 'installed' && registration.active)
          ) {
            setInstalling(false);
          }
        });
      },
      () => setInstalling(false),
    );
  };
  // Precaching Stockfish must not compete with the first page load.
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register, { once: true });
}

function subscribe(onChange: () => void): () => void {
  const container = serviceWorkers();
  const handleControllerChange = () => {
    cacheVerified = true;
    onChange();
    verifyOfflineCache();
  };
  listeners.add(onChange);
  container?.addEventListener('controllerchange', handleControllerChange);
  verifyOfflineCache();
  return () => {
    listeners.delete(onChange);
    container?.removeEventListener('controllerchange', handleControllerChange);
  };
}

function readOfflineReadiness(): OfflineReadiness {
  if (serviceWorkers()?.controller && cacheVerified) return 'ready';
  return installing ? 'caching' : 'online-only';
}

/** Registers the Service Worker in production and follows whether the app can run offline. */
export function useOfflineReadiness(): OfflineReadiness {
  useEffect(registerOfflineServiceWorker, []);
  return useSyncExternalStore(subscribe, readOfflineReadiness);
}

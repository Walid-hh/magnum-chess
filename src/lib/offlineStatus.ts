import { useEffect, useSyncExternalStore } from 'react';

/**
 * `ready` means a Service Worker controls this page, so the app shell and Stockfish are cached.
 * `caching` means that worker is still installing; `online-only` means neither.
 */
export type OfflineReadiness = 'ready' | 'caching' | 'online-only';

let registrationStarted = false;
let installing = false;
let cacheVerified = true;
let waitingWorker: ServiceWorker | null = null;
let reloadingForUpdate = false;
let reloadImpl: () => void = () => window.location.reload();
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
  if (next === installing) return;
  installing = next;
  notifyListeners();
}

function setCacheVerified(next: boolean): void {
  if (next === cacheVerified) return;
  cacheVerified = next;
  notifyListeners();
}

function setWaitingWorker(next: ServiceWorker | null): void {
  if (next === waitingWorker) return;
  waitingWorker = next;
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

/** Observe a ServiceWorkerRegistration for initial install and waiting upgrades. */
export function observeServiceWorkerRegistration(registration: ServiceWorkerRegistration): void {
  if (registration.waiting && registration.active) {
    setWaitingWorker(registration.waiting);
  }

  const watchInstalling = (worker: ServiceWorker) => {
    worker.addEventListener('statechange', () => {
      // `installed` beside an active worker is a waiting upgrade ready for user-triggered reload.
      if (worker.state === 'installed' && registration.active) {
        setInstalling(false);
        setWaitingWorker(worker);
      } else if (worker.state === 'activated' || worker.state === 'redundant') {
        setInstalling(false);
      }
    });
  };

  if (registration.installing) {
    watchInstalling(registration.installing);
  } else {
    setInstalling(false);
  }

  registration.addEventListener('updatefound', () => {
    if (registration.installing) {
      watchInstalling(registration.installing);
    }
  });
}

/** Registers the production Service Worker (`sw.js`, emitted by vite.config.ts) once. */
function registerOfflineServiceWorker(): void {
  const container = serviceWorkers();
  if (!import.meta.env.PROD || !container || registrationStarted) return;
  registrationStarted = true;
  setInstalling(true);

  const register = () => {
    container.register(`${import.meta.env.BASE_URL}sw.js`).then(
      (registration) => observeServiceWorkerRegistration(registration),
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
    if (reloadingForUpdate) {
      reloadingForUpdate = false;
      reloadImpl();
      return;
    }
    cacheVerified = true;
    waitingWorker = null;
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

function readUpdateReady(): boolean {
  return waitingWorker !== null;
}

/** Activate a waiting Service Worker and reload once it takes control. */
export function applyServiceWorkerUpdate(): void {
  if (!waitingWorker) return;
  reloadingForUpdate = true;
  waitingWorker.postMessage({ type: 'SKIP_WAITING' });
}

/** Registers the Service Worker in production and follows whether the app can run offline. */
export function useOfflineReadiness(): OfflineReadiness {
  useEffect(registerOfflineServiceWorker, []);
  return useSyncExternalStore(subscribe, readOfflineReadiness);
}

/** Tracks whether a newer Service Worker release is waiting to activate. */
export function useServiceWorkerUpdate(): { updateReady: boolean; applyUpdate: () => void } {
  const updateReady = useSyncExternalStore(subscribe, readUpdateReady);
  return { updateReady, applyUpdate: applyServiceWorkerUpdate };
}

/** Test-only helper to reset module-level Service Worker state between unit tests. */
export function resetOfflineStatusForTests(options?: { reload?: () => void }): void {
  registrationStarted = false;
  installing = false;
  cacheVerified = true;
  waitingWorker = null;
  reloadingForUpdate = false;
  reloadImpl = options?.reload ?? (() => window.location.reload());
  notifyListeners();
}

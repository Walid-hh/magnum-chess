import '@testing-library/jest-dom/vitest';
import 'fake-indexeddb/auto';

if (
  typeof HTMLMediaElement !== 'undefined' &&
  HTMLMediaElement.prototype.play.toString().includes('esValue[implSymbol].play()')
) {
  // Check the implementation behind jsdom's generated wrapper before replacing it.
  const audio = document.createElement('audio');
  const impl = Object.getOwnPropertySymbols(audio).find((symbol) => symbol.description === 'impl');
  const play = impl && Reflect.get(audio, impl)?.play;
  if (
    typeof play === 'function' &&
    play.toString().includes('notImplemented("HTMLMediaElement.prototype.play"')
  ) {
    HTMLMediaElement.prototype.play = () => Promise.resolve();
  }
}

function createPolyfillStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? (store.get(key) ?? null) : null;
    },
    key(index: number) {
      return [...store.keys()][index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
}

if (typeof window !== 'undefined' && typeof window.localStorage?.getItem !== 'function') {
  const memoryLocalStorage = createPolyfillStorage();
  Object.defineProperty(window, 'localStorage', {
    value: memoryLocalStorage,
    configurable: true,
    writable: true,
  });
  Object.defineProperty(globalThis, 'localStorage', {
    value: memoryLocalStorage,
    configurable: true,
    writable: true,
  });
}

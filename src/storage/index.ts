import { createBrowserStorage } from './browserStorage';
import type { StorageRepository } from './StorageRepository';

export type { StorageRepository } from './StorageRepository';
export { createMemoryStorage, type MemoryStorageInitialState } from './memoryStorage';
export {
  createBrowserStorage,
  readStoredPreferencesSync,
  PREFERENCES_STORAGE_KEY,
  DEFAULT_DB_NAME,
  DB_VERSION,
} from './browserStorage';

let activeStorage: StorageRepository = createBrowserStorage();

export function getStorageRepository(): StorageRepository {
  return activeStorage;
}

export function setStorageRepository(repository: StorageRepository): void {
  activeStorage = repository;
}

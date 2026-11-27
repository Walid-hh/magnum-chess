import { create } from 'zustand';
import {
  DEFAULT_USER_PREFERENCES,
  WORKSPACE_IDS,
  type BoardOrientation,
  type CrossModeHandoff,
  type ThemeMode,
  type UserPreferences,
  type WorkspaceId,
} from '../domain';
import { getStorageRepository, readStoredPreferencesSync } from '../storage';

export function parseWorkspaceFromHash(hash: string): WorkspaceId {
  const cleaned = hash.replace(/^#\/?/, '').trim();
  if ((WORKSPACE_IDS as readonly string[]).includes(cleaned)) {
    return cleaned as WorkspaceId;
  }
  return 'training-hub';
}

export function applyThemeToDocument(theme: ThemeMode): void {
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.theme = theme;
  }
}

export interface AppStoreState {
  activeWorkspace: WorkspaceId;
  preferences: UserPreferences;
  hydrated: boolean;
  handoff: CrossModeHandoff | null;
  /** Switch workspace directly, dropping any handoff that was not consumed. */
  setWorkspace: (workspace: WorkspaceId) => void;
  /** Switch workspace and hand it `handoff` (targeted at that workspace) in one update. */
  navigateWithHandoff: (workspace: WorkspaceId, handoff: CrossModeHandoff) => void;
  hydratePreferences: () => Promise<void>;
  updatePreferences: (patch: Partial<UserPreferences>) => Promise<void>;
  toggleTheme: () => Promise<void>;
  setShowCoordinates: (show: boolean) => Promise<void>;
  setShowSquareCoordinates: (show: boolean) => Promise<void>;
  setSoundEnabled: (enabled: boolean) => Promise<void>;
  setDefaultBoardOrientation: (orientation: BoardOrientation) => Promise<void>;
  setHandoff: (handoff: CrossModeHandoff) => void;
  clearHandoff: () => void;
}

function getInitialWorkspace(): WorkspaceId {
  if (typeof window === 'undefined') {
    return 'training-hub';
  }
  return parseWorkspaceFromHash(window.location.hash);
}

function getInitialPreferences(): UserPreferences {
  if (typeof window === 'undefined') {
    return { ...DEFAULT_USER_PREFERENCES };
  }
  const prefs = readStoredPreferencesSync();
  applyThemeToDocument(prefs.theme);
  return prefs;
}

function syncWorkspaceHash(workspace: WorkspaceId): void {
  if (typeof window !== 'undefined') {
    const targetHash = workspace === 'training-hub' ? '#/' : `#/${workspace}`;
    if (window.location.hash !== targetHash) {
      window.history.replaceState(null, '', targetHash);
    }
  }
}

export const useAppStore = create<AppStoreState>((set, get) => ({
  activeWorkspace: getInitialWorkspace(),
  preferences: getInitialPreferences(),
  hydrated: false,
  handoff: null,

  setWorkspace(workspace) {
    set({ activeWorkspace: workspace, handoff: null });
    syncWorkspaceHash(workspace);
  },

  navigateWithHandoff(workspace, handoff) {
    set({ activeWorkspace: workspace, handoff: { ...handoff, targetWorkspace: workspace } });
    syncWorkspaceHash(workspace);
  },

  async hydratePreferences() {
    const prefs = await getStorageRepository().getPreferences();
    applyThemeToDocument(prefs.theme);
    set({ preferences: prefs, hydrated: true });
  },

  async updatePreferences(patch) {
    const optimistic = { ...get().preferences, ...patch };
    applyThemeToDocument(optimistic.theme);
    set({ preferences: optimistic });
    const persisted = await getStorageRepository().savePreferences(patch);
    applyThemeToDocument(persisted.theme);
    set({ preferences: persisted });
  },

  async toggleTheme() {
    const nextTheme: ThemeMode = get().preferences.theme === 'dark' ? 'light' : 'dark';
    await get().updatePreferences({ theme: nextTheme });
  },

  async setShowCoordinates(show) {
    await get().updatePreferences({ showCoordinates: show });
  },

  async setShowSquareCoordinates(show) {
    await get().updatePreferences({ showSquareCoordinates: show });
  },

  async setSoundEnabled(enabled) {
    await get().updatePreferences({ soundEnabled: enabled });
  },

  async setDefaultBoardOrientation(orientation) {
    await get().updatePreferences({ defaultBoardOrientation: orientation });
  },

  setHandoff(handoff) {
    set({ handoff });
  },

  clearHandoff() {
    set({ handoff: null });
  },
}));

export function resetAppStoreForTests(): void {
  applyThemeToDocument(DEFAULT_USER_PREFERENCES.theme);
  useAppStore.setState({
    activeWorkspace: 'training-hub',
    preferences: { ...DEFAULT_USER_PREFERENCES },
    hydrated: false,
    handoff: null,
  });
}

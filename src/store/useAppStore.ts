import { create } from 'zustand';
import {
  DEFAULT_USER_PREFERENCES,
  WORKSPACE_IDS,
  resolveBoardTheme,
  type AppThemeId,
  type BoardOrientation,
  type BoardThemeId,
  type CrossModeHandoff,
  type PieceSetId,
  type ThemeMode,
  type UserPreferences,
  type WorkspaceId,
} from '../domain';
import { getStorageRepository, readStoredPreferencesSync, type StorageMode } from '../storage';

export function parseWorkspaceFromHash(hash: string): WorkspaceId {
  const cleaned = hash.replace(/^#\/?/, '').trim();
  if ((WORKSPACE_IDS as readonly string[]).includes(cleaned)) {
    return cleaned as WorkspaceId;
  }
  return 'training-hub';
}

/** Mirror the Appearance preferences onto `<html>`, where the stylesheets read them. */
export function applyAppearanceToDocument(
  prefs: Pick<UserPreferences, 'theme' | 'appTheme' | 'boardTheme' | 'pieceSet'>,
): void {
  if (typeof document === 'undefined') {
    return;
  }
  const { dataset } = document.documentElement;
  dataset.theme = prefs.theme;
  dataset.appTheme = prefs.appTheme;
  dataset.boardTheme = resolveBoardTheme(prefs.appTheme, prefs.boardTheme);
  dataset.pieceSet = prefs.pieceSet;
}

export interface OpeningResumePosition {
  lineId: string;
  ply: number;
}

export interface AppStoreState {
  activeWorkspace: WorkspaceId;
  preferences: UserPreferences;
  hydrated: boolean;
  handoff: CrossModeHandoff | null;
  /** Session memory of the last studied Line and ply per Opening Course so Resume never resets to 0. */
  openingCoursePositions: Record<string, OpeningResumePosition>;
  /** Progress is being kept in temporary session memory and will not survive a reload. */
  storageDegraded: boolean;
  /** Keep `storageDegraded` in step with the storage repository; returns an unsubscribe function. */
  watchStorageMode: () => () => void;
  /** Switch workspace directly, dropping any handoff that was not consumed. */
  setWorkspace: (workspace: WorkspaceId) => void;
  /** Switch workspace and hand it `handoff` (targeted at that workspace) in one update. */
  navigateWithHandoff: (workspace: WorkspaceId, handoff: CrossModeHandoff) => void;
  hydratePreferences: () => Promise<void>;
  updatePreferences: (patch: Partial<UserPreferences>) => Promise<void>;
  toggleTheme: () => Promise<void>;
  setColorMode: (theme: ThemeMode) => Promise<void>;
  setAppTheme: (appTheme: AppThemeId) => Promise<void>;
  /** Pass `null` to follow the App Theme's default Board Theme again. */
  setBoardTheme: (boardTheme: BoardThemeId | null) => Promise<void>;
  setPieceSet: (pieceSet: PieceSetId) => Promise<void>;
  /** Pass `null` to let the viewport width decide again. */
  setSidebarCollapsed: (collapsed: boolean | null) => Promise<void>;
  setShowCoordinates: (show: boolean) => Promise<void>;
  setShowSquareCoordinates: (show: boolean) => Promise<void>;
  setSoundEnabled: (enabled: boolean) => Promise<void>;
  setDefaultBoardOrientation: (orientation: BoardOrientation) => Promise<void>;
  setOpeningCoursePosition: (courseId: string, position: OpeningResumePosition) => void;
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
  applyAppearanceToDocument(prefs);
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
  openingCoursePositions: {},
  storageDegraded: false,

  watchStorageMode() {
    const storage = getStorageRepository();
    const apply = (mode: StorageMode | undefined) => set({ storageDegraded: mode === 'memory' });
    const unsubscribe = storage.subscribeStorageMode?.(apply);
    // Past changes are not replayed, so read the current mode too.
    apply(storage.getStorageMode?.());
    return () => unsubscribe?.();
  },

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
    applyAppearanceToDocument(prefs);
    set({ preferences: prefs, hydrated: true });
  },

  async updatePreferences(patch) {
    const optimistic = { ...get().preferences, ...patch };
    applyAppearanceToDocument(optimistic);
    set({ preferences: optimistic });
    const persisted = await getStorageRepository().savePreferences(patch);
    applyAppearanceToDocument(persisted);
    set({ preferences: persisted });
  },

  async toggleTheme() {
    const nextTheme: ThemeMode = get().preferences.theme === 'dark' ? 'light' : 'dark';
    await get().updatePreferences({ theme: nextTheme });
  },

  async setColorMode(theme) {
    await get().updatePreferences({ theme });
  },

  async setAppTheme(appTheme) {
    await get().updatePreferences({ appTheme });
  },

  async setBoardTheme(boardTheme) {
    await get().updatePreferences({ boardTheme });
  },

  async setPieceSet(pieceSet) {
    await get().updatePreferences({ pieceSet });
  },

  async setSidebarCollapsed(collapsed) {
    await get().updatePreferences({ sidebarCollapsed: collapsed });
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

  setOpeningCoursePosition(courseId, position) {
    set((state) => ({
      openingCoursePositions: {
        ...state.openingCoursePositions,
        [courseId]: position,
      },
    }));
  },

  setHandoff(handoff) {
    set({ handoff });
  },

  clearHandoff() {
    set({ handoff: null });
  },
}));

export function resetAppStoreForTests(): void {
  applyAppearanceToDocument(DEFAULT_USER_PREFERENCES);
  useAppStore.setState({
    activeWorkspace: 'training-hub',
    preferences: { ...DEFAULT_USER_PREFERENCES },
    hydrated: false,
    handoff: null,
    openingCoursePositions: {},
    storageDegraded: false,
  });
}

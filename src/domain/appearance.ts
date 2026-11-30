/**
 * Appearance catalogs: App Themes, Board Themes and Piece Sets (see GLOSSARY.md).
 * `index.html` repeats the IDs and default pairings for its pre-paint script; keep them in sync.
 */
import type { ThemeMode } from './types';

export const APP_THEME_IDS = [
  'atelier-indigo',
  'atelier-brass',
  'obsidian-slate',
  'tournament-club',
] as const;

export type AppThemeId = (typeof APP_THEME_IDS)[number];

export const BOARD_THEME_IDS = [
  'walnut',
  'royal-plum',
  'tournament-green',
  'slate-blue',
  'charcoal-marble',
] as const;

export type BoardThemeId = (typeof BOARD_THEME_IDS)[number];

export const PIECE_SET_IDS = ['classic', 'atelier', 'modern'] as const;

export type PieceSetId = (typeof PIECE_SET_IDS)[number];

/** Preview colors only; the live palette lives in `styles/themes.css`. */
export interface AppThemeSwatch {
  canvas: string;
  card: string;
  accent: string;
}

export interface AppThemeMeta {
  id: AppThemeId;
  name: string;
  description: string;
  swatch: Record<ThemeMode, AppThemeSwatch>;
  defaultBoardTheme: BoardThemeId;
}

export interface BoardThemeMeta {
  id: BoardThemeId;
  name: string;
  description: string;
  swatch: { light: string; dark: string; highlight: string; rim: string };
}

export interface PieceSetMeta {
  id: PieceSetId;
  name: string;
  description: string;
  swatch: { white: string; black: string };
}

const APP_THEME_CATALOG: Record<AppThemeId, Omit<AppThemeMeta, 'id'>> = {
  'atelier-indigo': {
    name: 'Atelier Indigo',
    description: 'Default',
    swatch: {
      dark: { canvas: '#141311', card: '#201e1b', accent: '#5e38e8' },
      light: { canvas: '#f6f2ea', card: '#fdfbf7', accent: '#4724d6' },
    },
    defaultBoardTheme: 'walnut',
  },
  'atelier-brass': {
    name: 'Atelier Brass',
    description: 'Heritage',
    swatch: {
      dark: { canvas: '#161411', card: '#221f1a', accent: '#d4a259' },
      light: { canvas: '#f6f1e7', card: '#fffbf3', accent: '#8c5a1f' },
    },
    defaultBoardTheme: 'walnut',
  },
  'obsidian-slate': {
    name: 'Obsidian Slate',
    description: 'Cool Studio',
    swatch: {
      dark: { canvas: '#111317', card: '#1a1d24', accent: '#3b82f6' },
      light: { canvas: '#f4f6f9', card: '#ffffff', accent: '#2563eb' },
    },
    defaultBoardTheme: 'slate-blue',
  },
  'tournament-club': {
    name: 'Tournament Club',
    description: 'Classic Felt',
    swatch: {
      dark: { canvas: '#121614', card: '#1b211d', accent: '#2f9e66' },
      light: { canvas: '#f4f5f0', card: '#fcfdf9', accent: '#1f7a4c' },
    },
    defaultBoardTheme: 'tournament-green',
  },
};

const BOARD_THEME_CATALOG: Record<BoardThemeId, Omit<BoardThemeMeta, 'id'>> = {
  walnut: {
    name: 'Walnut',
    description: 'Warm parchment and walnut wood',
    swatch: { light: '#dfc398', dark: '#9c6b4d', highlight: '#f0bc61', rim: '#b28160' },
  },
  'royal-plum': {
    name: 'Royal Plum',
    description: 'Pale lilac and muted plum',
    swatch: { light: '#e6e1ec', dark: '#796891', highlight: '#dcc18f', rim: '#a08bae' },
  },
  'tournament-green': {
    name: 'Tournament Green',
    description: 'Cream and club green',
    swatch: { light: '#eeeed2', dark: '#769656', highlight: '#deda67', rim: '#9caa72' },
  },
  'slate-blue': {
    name: 'Slate Blue',
    description: 'Cool grey and slate blue',
    swatch: { light: '#dee3e6', dark: '#8ca2ad', highlight: '#efd099', rim: '#9ab0bb' },
  },
  'charcoal-marble': {
    name: 'Charcoal Marble',
    description: 'Stone and charcoal',
    swatch: { light: '#d8d5cf', dark: '#6f6b64', highlight: '#d3b494', rim: '#8c8378' },
  },
};

const PIECE_SET_CATALOG: Record<PieceSetId, Omit<PieceSetMeta, 'id'>> = {
  classic: {
    name: 'Classic',
    description: 'cburnett · Default',
    swatch: { white: '#ffffff', black: '#000000' },
  },
  atelier: {
    name: 'Atelier',
    description: 'Merida-inspired',
    swatch: { white: '#fff6e1', black: '#282322' },
  },
  modern: {
    name: 'Modern',
    description: 'Alpha-inspired',
    swatch: { white: '#fff6e1', black: '#282322' },
  },
};

export function getAppThemeMeta(id: AppThemeId): AppThemeMeta {
  return { id, ...APP_THEME_CATALOG[id] };
}

export function getBoardThemeMeta(id: BoardThemeId): BoardThemeMeta {
  return { id, ...BOARD_THEME_CATALOG[id] };
}

/** Catalogs in display order. */
export const APP_THEMES: readonly AppThemeMeta[] = APP_THEME_IDS.map(getAppThemeMeta);
export const BOARD_THEMES: readonly BoardThemeMeta[] = BOARD_THEME_IDS.map(getBoardThemeMeta);
export const PIECE_SETS: readonly PieceSetMeta[] = PIECE_SET_IDS.map((id) => ({
  id,
  ...PIECE_SET_CATALOG[id],
}));

const isOneOf = <T extends string>(ids: readonly T[], value: unknown): value is T =>
  (ids as readonly unknown[]).includes(value);

export const isAppThemeId = (value: unknown): value is AppThemeId => isOneOf(APP_THEME_IDS, value);

export const isBoardThemeId = (value: unknown): value is BoardThemeId =>
  isOneOf(BOARD_THEME_IDS, value);

export const isPieceSetId = (value: unknown): value is PieceSetId => isOneOf(PIECE_SET_IDS, value);

export function getDefaultBoardThemeForAppTheme(appTheme: AppThemeId): BoardThemeId {
  return APP_THEME_CATALOG[appTheme].defaultBoardTheme;
}

/** A `null` override means the Board Theme follows the App Theme. */
export function resolveBoardTheme(
  appTheme: AppThemeId,
  boardThemeOverride: BoardThemeId | null,
): BoardThemeId {
  return boardThemeOverride ?? getDefaultBoardThemeForAppTheme(appTheme);
}

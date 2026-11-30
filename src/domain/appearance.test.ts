import { expect, it } from 'vitest';
import { resolveBoardTheme } from './appearance';

it.each([
  { appTheme: 'atelier-indigo', boardTheme: 'walnut' },
  { appTheme: 'atelier-brass', boardTheme: 'walnut' },
  { appTheme: 'obsidian-slate', boardTheme: 'slate-blue' },
  { appTheme: 'tournament-club', boardTheme: 'tournament-green' },
] as const)(
  'pairs $appTheme with $boardTheme when the Board Theme follows the App Theme',
  ({ appTheme, boardTheme }) => {
    expect(resolveBoardTheme(appTheme, null)).toBe(boardTheme);
  },
);

it('keeps an explicit Royal Plum Board Theme under Obsidian Slate', () => {
  expect(resolveBoardTheme('obsidian-slate', 'royal-plum')).toBe('royal-plum');
});

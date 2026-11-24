import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from './App';
import { createMemoryStorage, setStorageRepository } from './storage';
import { resetAppStoreForTests } from './store/useAppStore';

describe('App shell, navigation, and theme persistence', () => {
  beforeEach(() => {
    window.location.hash = '';
    document.documentElement.dataset.theme = 'dark';
    const storage = createMemoryStorage();
    setStorageRepository(storage);
    resetAppStoreForTests();
  });

  it('boots on Training Hub in dark mode and switches cleanly across all five workspaces', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(screen.getByRole('heading', { level: 1, name: 'Training Hub' })).toBeInTheDocument();

    const nav = screen.getByRole('navigation', { name: /workspaces/i });
    const workspaces = [
      { navLabel: 'Analysis', heading: 'Analysis' },
      { navLabel: 'Openings', heading: 'Opening Catalog' },
      { navLabel: 'Puzzles', heading: 'Puzzles' },
      { navLabel: 'Bots', heading: 'Bots' },
      { navLabel: 'Training Hub', heading: 'Training Hub' },
    ];

    for (const item of workspaces) {
      const button = nav.querySelector(`button[data-workspace-label="${item.navLabel}"]`);
      expect(button).not.toBeNull();
      await user.click(button as HTMLElement);
      expect(button).toHaveAttribute('aria-current', 'page');
      expect(screen.getByRole('heading', { level: 1, name: item.heading })).toBeInTheDocument();
    }
  });

  it('toggles light theme and persists the updated preference through StorageRepository', async () => {
    const user = userEvent.setup();
    const storage = createMemoryStorage();
    setStorageRepository(storage);
    resetAppStoreForTests();

    render(<App />);

    const toggle = screen.getByRole('button', { name: /switch to light theme/i });
    await user.click(toggle);

    expect(document.documentElement.dataset.theme).toBe('light');
    expect(screen.getByRole('button', { name: /switch to dark theme/i })).toBeInTheDocument();

    await waitFor(async () => {
      expect((await storage.getPreferences()).theme).toBe('light');
    });
  });

  it('hydrates persisted light theme from StorageRepository on startup', async () => {
    const storage = createMemoryStorage({
      preferences: { theme: 'light', showCoordinates: false, soundEnabled: false },
    });
    setStorageRepository(storage);
    resetAppStoreForTests();

    render(<App />);

    await waitFor(() => {
      expect(document.documentElement.dataset.theme).toBe('light');
    });
    expect(screen.getByRole('button', { name: /switch to dark theme/i })).toBeInTheDocument();
  });
});

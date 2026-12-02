import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { observeServiceWorkerRegistration, resetOfflineStatusForTests } from './lib/offlineStatus';
import {
  createMemoryStorage,
  setStorageRepository,
  type StorageMode,
  type StorageModeListener,
  type StorageRepository,
} from './storage';
import { resetAppStoreForTests } from './store/useAppStore';

function setViewport(width: number) {
  vi.stubGlobal('innerWidth', width);
  vi.stubGlobal('matchMedia', (query: string) => {
    // jsdom has no matchMedia. Model width queries used for desktop breakpoints.
    const bounds = [...query.matchAll(/\((min|max)-width:\s*(\d+)px\)/g)];
    const matches =
      bounds.length > 0 &&
      bounds.every(([, bound, pixels]) =>
        bound === 'min' ? width >= Number(pixels) : width <= Number(pixels),
      );
    return Object.assign(new EventTarget(), {
      matches,
      media: query,
      onchange: null,
      addListener() {},
      removeListener() {},
    });
  });
}

async function openAppearance(user: ReturnType<typeof userEvent.setup>) {
  const trigger = screen.getByRole('button', { name: 'Appearance' });
  await user.click(trigger);
  return {
    trigger,
    dialog: within(screen.getByRole('dialog', { name: 'Appearance' })),
  };
}

describe('App shell, navigation, and theme persistence', () => {
  let storage: StorageRepository;

  beforeEach(() => {
    setViewport(1440);
    window.location.hash = '';
    document.documentElement.dataset.theme = 'dark';
    delete document.documentElement.dataset.appTheme;
    delete document.documentElement.dataset.boardTheme;
    delete document.documentElement.dataset.pieceSet;
    storage = createMemoryStorage();
    setStorageRepository(storage);
    resetAppStoreForTests();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows Offline ready only after a Service Worker controls the page', async () => {
    const serviceWorker = Object.assign(new EventTarget(), {
      controller: null as { state: 'activated' } | null,
    });
    const original = Object.getOwnPropertyDescriptor(navigator, 'serviceWorker');
    Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: serviceWorker });

    try {
      await act(async () => {
        render(<App />);
      });
      const rail = within(screen.getByRole('complementary'));
      expect(rail.queryByText('Offline ready')).not.toBeInTheDocument();

      act(() => {
        serviceWorker.controller = { state: 'activated' };
        serviceWorker.dispatchEvent(new Event('controllerchange'));
      });

      expect(await rail.findByText('Offline ready')).toBeVisible();
    } finally {
      if (original) Object.defineProperty(navigator, 'serviceWorker', original);
      else Reflect.deleteProperty(navigator, 'serviceWorker');
    }
  });

  it('prompts to reload only when a Service Worker upgrade waits beside an active worker', async () => {
    const user = userEvent.setup();
    const reload = vi.fn();
    resetOfflineStatusForTests({ reload });

    const serviceWorker = Object.assign(new EventTarget(), {
      controller: { state: 'activated' },
    });
    const original = Object.getOwnPropertyDescriptor(navigator, 'serviceWorker');
    Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: serviceWorker });

    const makeWorker = (state: ServiceWorkerState) =>
      Object.assign(new EventTarget(), {
        state,
        postMessage: vi.fn(),
      }) as unknown as ServiceWorker &
        EventTarget & { state: ServiceWorkerState; postMessage: ReturnType<typeof vi.fn> };

    try {
      await act(async () => {
        render(<App />);
      });

      // First-time install (no active worker) must not trigger an update banner.
      const firstWorker = makeWorker('installing');
      const firstReg = Object.assign(new EventTarget(), {
        active: null,
        waiting: null,
        installing: firstWorker,
      }) as unknown as ServiceWorkerRegistration;
      act(() => {
        observeServiceWorkerRegistration(firstReg);
        firstWorker.state = 'installed';
        firstWorker.dispatchEvent(new Event('statechange'));
      });
      expect(screen.queryByRole('button', { name: 'Reload' })).not.toBeInTheDocument();

      // Upgrade installing beside an active worker prompts the user, posts SKIP_WAITING, and reloads on controllerchange.
      const nextWorker = makeWorker('installing');
      const upgradeReg = Object.assign(new EventTarget(), {
        active: makeWorker('activated'),
        waiting: null,
        installing: nextWorker,
      }) as unknown as ServiceWorkerRegistration;
      act(() => {
        observeServiceWorkerRegistration(upgradeReg);
        nextWorker.state = 'installed';
        nextWorker.dispatchEvent(new Event('statechange'));
      });

      await user.click(await screen.findByRole('button', { name: 'Reload' }));
      expect(nextWorker.postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' });
      expect(reload).not.toHaveBeenCalled();

      act(() => {
        serviceWorker.dispatchEvent(new Event('controllerchange'));
      });
      expect(reload).toHaveBeenCalledTimes(1);
    } finally {
      resetOfflineStatusForTests();
      if (original) Object.defineProperty(navigator, 'serviceWorker', original);
      else Reflect.deleteProperty(navigator, 'serviceWorker');
    }
  });

  it('warns when IndexedDB falls back to session memory and keeps workspaces usable', async () => {
    const user = userEvent.setup();
    const listeners = new Set<StorageModeListener>();
    let mode: StorageMode = 'indexeddb';
    setStorageRepository({
      ...storage,
      getStorageMode: () => mode,
      subscribeStorageMode(listener) {
        listeners.add(listener);
        return () => {
          listeners.delete(listener);
        };
      },
    });
    await act(async () => {
      render(<App />);
    });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    act(() => {
      mode = 'memory';
      for (const listener of listeners) listener(mode, 'IndexedDB could not be opened');
    });

    expect(screen.getByRole('alert')).toHaveTextContent(/temporary|memory/i);
    const nav = within(screen.getByRole('navigation', { name: 'Workspaces' }));
    await user.click(nav.getByRole('button', { name: 'Openings' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Opening Catalog' })).toBeVisible();
  });

  it('boots on Training Hub in dark mode and switches cleanly across existing workspaces', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Training Hub' }),
    ).toBeInTheDocument();

    const nav = within(screen.getByRole('navigation', { name: 'Workspaces' }));
    const workspaces = [
      { navLabel: 'Analysis', heading: 'Analysis' },
      { navLabel: 'Openings', heading: 'Opening Catalog' },
      { navLabel: 'Puzzles', heading: 'Puzzles' },
      { navLabel: 'Bots', heading: 'Bots' },
      { navLabel: 'Training Hub', heading: 'Training Hub' },
    ];

    for (const item of workspaces) {
      const button = nav.getByRole('button', { name: item.navLabel });
      await user.click(button);
      expect(button).toHaveAttribute('aria-current', 'page');
      expect(
        await screen.findByRole('heading', { level: 1, name: item.heading }),
      ).toBeInTheDocument();
    }
  });

  it('opens Checkmate Patterns from the fourth sidebar position between Openings and Puzzles', async () => {
    const user = userEvent.setup();
    render(<App />);

    const nav = within(screen.getByRole('navigation', { name: 'Workspaces' }));
    const checkmates = nav.getByRole('button', { name: 'Checkmate Patterns' });
    expect(nav.getAllByRole('button')).toEqual(
      ['Training Hub', 'Analysis', 'Openings', 'Checkmate Patterns', 'Puzzles', 'Bots'].map(
        (name) => nav.getByRole('button', { name }),
      ),
    );
    await user.click(checkmates);

    expect(checkmates).toHaveAttribute('aria-current', 'page');
    expect(window.location.hash).toBe('#/checkmates');
    expect(
      await screen.findByRole('heading', { level: 1, name: /checkmate (patterns|catalog)/i }),
    ).toBeVisible();
  });

  it('switches to Checkmate Patterns on a #/checkmates hash change', async () => {
    render(<App />);
    expect(await screen.findByRole('heading', { level: 1, name: 'Training Hub' })).toBeVisible();

    window.history.replaceState(null, '', '#/checkmates');
    fireEvent(window, new HashChangeEvent('hashchange'));
    expect(
      await screen.findByRole('heading', { level: 1, name: /checkmate (patterns|catalog)/i }),
    ).toBeVisible();
  });

  it('applies and saves Light Color Mode selected in Appearance', async () => {
    const user = userEvent.setup();
    render(<App />);

    const { dialog } = await openAppearance(user);
    await user.click(dialog.getByRole('button', { name: 'Light' }));
    expect(document.documentElement.dataset.theme).toBe('light');

    await waitFor(async () => {
      expect((await storage.getPreferences()).theme).toBe('light');
    });
  });

  it('opens Appearance at body level outside the mobile shell stacking contexts', async () => {
    setViewport(390);
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Appearance' }));

    const dialog = screen.getByRole('dialog', { name: 'Appearance' });
    expect(dialog.parentElement === document.body, 'Appearance is a direct child of body').toBe(
      true,
    );
  });

  it('filters the Opening Catalog to Intermediate courses with segmented Skill Level buttons', async () => {
    const user = userEvent.setup();
    render(<App />);

    const nav = within(screen.getByRole('navigation', { name: 'Workspaces' }));
    await user.click(nav.getByRole('button', { name: 'Openings' }));

    const filters = within(await screen.findByRole('region', { name: 'Catalog filters' }));
    const group = within(filters.getByRole('group', { name: 'Filter by Skill Level' }));
    const all = group.getByRole('button', { name: 'All', pressed: true });
    const intermediate = group.getByRole('button', { name: 'Intermediate', pressed: false });
    expect(group.getByRole('button', { name: 'Beginner', pressed: false })).toBeVisible();
    expect(group.getByRole('button', { name: 'Advanced', pressed: false })).toBeVisible();
    expect(filters.queryByRole('combobox', { name: 'Skill Level' })).not.toBeInTheDocument();

    await user.click(intermediate);

    expect(intermediate).toHaveAttribute('aria-pressed', 'true');
    expect(all).toHaveAttribute('aria-pressed', 'false');
    for (const course of screen.getAllByRole('article')) {
      expect(within(course).getByText('Intermediate', { exact: true })).toBeVisible();
    }
  });

  it('applies saved Appearance preferences to the document on startup', async () => {
    const saved = {
      theme: 'light',
      appTheme: 'obsidian-slate',
      boardTheme: 'royal-plum',
      pieceSet: 'modern',
    } as const;
    setStorageRepository(createMemoryStorage({ preferences: saved }));

    render(<App />);

    await waitFor(() => {
      expect(document.documentElement.dataset).toMatchObject(saved);
    });
  });

  it('follows the App Theme until a Board Theme override is chosen and resumes pairing on reset', async () => {
    const user = userEvent.setup();
    render(<App />);
    const { dialog } = await openAppearance(user);
    const root = document.documentElement;

    await user.click(dialog.getByRole('button', { name: 'Obsidian Slate' }));
    expect(root.dataset).toMatchObject({ appTheme: 'obsidian-slate', boardTheme: 'slate-blue' });
    await waitFor(async () => {
      expect(await storage.getPreferences()).toMatchObject({
        appTheme: 'obsidian-slate',
        boardTheme: null,
      });
    });

    await user.click(dialog.getByRole('button', { name: 'Royal Plum' }));
    expect(root.dataset.boardTheme).toBe('royal-plum');
    await waitFor(async () => {
      expect(await storage.getPreferences()).toMatchObject({ boardTheme: 'royal-plum' });
    });

    await user.click(dialog.getByRole('button', { name: 'Tournament Club' }));
    expect(root.dataset).toMatchObject({ appTheme: 'tournament-club', boardTheme: 'royal-plum' });
    await waitFor(async () => {
      expect(await storage.getPreferences()).toMatchObject({
        appTheme: 'tournament-club',
        boardTheme: 'royal-plum',
      });
    });

    const resetButton = { name: 'Reset to Tournament Green' };
    await user.click(dialog.getByRole('button', resetButton));
    expect(root.dataset.boardTheme).toBe('tournament-green');
    expect(dialog.queryByRole('button', resetButton)).not.toBeInTheDocument();
    await waitFor(async () => {
      expect(await storage.getPreferences()).toMatchObject({ boardTheme: null });
    });
  });

  it('keeps following the App Theme when the paired Board Theme is picked and hides a no-op reset', async () => {
    const user = userEvent.setup();
    render(<App />);
    const { dialog } = await openAppearance(user);
    const root = document.documentElement;

    await user.click(dialog.getByRole('button', { name: 'Walnut' }));
    await user.click(dialog.getByRole('button', { name: 'Obsidian Slate' }));
    expect(root.dataset.boardTheme).toBe('slate-blue');

    await user.click(dialog.getByRole('button', { name: 'Walnut' }));
    await user.click(dialog.getByRole('button', { name: 'Atelier Indigo' }));
    expect(root.dataset.boardTheme).toBe('walnut');
    expect(dialog.queryByRole('button', { name: /^Reset to/ })).not.toBeInTheDocument();
  });

  it('dismisses Appearance when keyboard focus leaves it', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openAppearance(user);
    const outside = within(screen.getByRole('navigation', { name: 'Workspaces' })).getByRole(
      'button',
      { name: 'Training Hub' },
    );

    act(() => outside.focus());

    expect(screen.queryByRole('dialog', { name: 'Appearance' })).not.toBeInTheDocument();
    expect(outside).toHaveFocus();
  });

  it('applies and saves the Modern Piece Set selected in Appearance', async () => {
    const user = userEvent.setup();
    render(<App />);
    const { dialog } = await openAppearance(user);

    await user.click(dialog.getByRole('button', { name: 'Modern' }));
    expect(document.documentElement.dataset.pieceSet).toBe('modern');
    await waitFor(async () => {
      expect(await storage.getPreferences()).toMatchObject({ pieceSet: 'modern' });
    });
  });

  it('dismisses Appearance on Escape and restores focus to its trigger', async () => {
    const user = userEvent.setup();
    render(<App />);
    const { dialog, trigger } = await openAppearance(user);
    dialog.getByRole('button', { name: 'Light' }).focus();

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('dialog', { name: 'Appearance' })).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('dismisses Appearance on an outside pointer click on non-focusable content', async () => {
    const user = userEvent.setup();
    render(<App />);
    const { trigger } = await openAppearance(user);

    // A heading takes no focus, so only the pointer path (not focusin) can close the popover.
    await user.click(await screen.findByRole('heading', { level: 1, name: 'Training Hub' }));

    expect(screen.queryByRole('dialog', { name: 'Appearance' })).not.toBeInTheDocument();
    expect(trigger).not.toHaveFocus();
  });

  it.each([
    { width: 1024, toggleName: 'Expand sidebar' },
    { width: 1440, toggleName: 'Collapse sidebar' },
  ])('uses the automatic desktop rail state at $width px', async ({ width, toggleName }) => {
    setViewport(width);
    render(<App />);

    expect(await screen.findByRole('button', { name: toggleName })).toBeVisible();
  });

  it('restores explicit sidebar choices across remounts when the width would select the opposite state', async () => {
    setViewport(1024);
    const user = userEvent.setup();
    const { unmount } = render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Expand sidebar' }));

    expect(screen.getByRole('button', { name: 'Collapse sidebar' })).toBeVisible();
    await waitFor(async () => {
      expect(await storage.getPreferences()).toMatchObject({ sidebarCollapsed: false });
    });

    unmount();
    resetAppStoreForTests();
    const reopened = render(<App />);
    expect(await screen.findByRole('button', { name: 'Collapse sidebar' })).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Collapse sidebar' }));
    expect(screen.getByRole('button', { name: 'Expand sidebar' })).toBeVisible();
    await waitFor(async () => {
      expect(await storage.getPreferences()).toMatchObject({ sidebarCollapsed: true });
    });

    reopened.unmount();
    setViewport(1440);
    resetAppStoreForTests();
    render(<App />);
    expect(await screen.findByRole('button', { name: 'Expand sidebar' })).toBeVisible();
  });
});

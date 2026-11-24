import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { createMemoryStorage, setStorageRepository, type StorageRepository } from '../storage';
import { resetAppStoreForTests, useAppStore } from '../store/useAppStore';
import { OpeningsWorkspace } from './OpeningsWorkspace';

describe('Openings workspace', () => {
  let storage: StorageRepository;

  beforeEach(() => {
    storage = createMemoryStorage();
    setStorageRepository(storage);
    resetAppStoreForTests();
  });

  it('persists a bookmark from the Opening Catalog and filters to Bookmarked courses', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<OpeningsWorkspace />);

    await user.click(screen.getByRole('button', { name: 'Bookmark Evans Gambit' }));
    await waitFor(async () =>
      expect((await storage.getOpeningProgress('evans-gambit'))?.bookmarked).toBe(true),
    );

    await user.click(screen.getByRole('button', { name: 'Bookmarked' }));
    const courses = screen.getByLabelText('Opening Courses');
    expect(
      within(courses)
        .getAllByRole('heading', { level: 2 })
        .map((h) => h.textContent),
    ).toEqual(['Evans Gambit']);

    unmount();
    render(<OpeningsWorkspace />);
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Bookmark Evans Gambit' })).toHaveAttribute(
        'aria-pressed',
        'true',
      ),
    );
  });

  it('steps a Line in Learn Mode with the keyboard, records it learned, and hands off to Analysis', async () => {
    const user = userEvent.setup();
    render(<OpeningsWorkspace />);

    const italian = screen.getByRole('article', { name: 'Italian Game' });
    await user.click(within(italian).getByRole('button', { name: /open opening course/i }));
    expect(screen.getByRole('heading', { level: 1, name: 'Italian Game' })).toBeInTheDocument();

    await user.keyboard('{ArrowRight}');
    const explanation = screen.getByRole('region', { name: 'Move explanation' });
    expect(explanation).toHaveTextContent('1. e4');
    expect(explanation).toHaveTextContent('Claims the centre and opens lines');

    await user.keyboard('{ArrowDown}');
    await waitFor(async () =>
      expect((await storage.getOpeningProgress('italian-game'))?.completedLineIds).toEqual([
        'giuoco-piano-c3-d4',
      ]),
    );

    await user.keyboard('{ArrowUp}{ArrowRight}{ArrowRight}');
    await user.click(screen.getByRole('button', { name: /open in analysis/i }));
    const state = useAppStore.getState();
    expect(state.activeWorkspace).toBe('analysis');
    expect(state.handoff).toMatchObject({
      fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2',
      pgn: '1. e4 e5',
      sourceWorkspace: 'openings',
      orientation: 'white',
    });
  });
});

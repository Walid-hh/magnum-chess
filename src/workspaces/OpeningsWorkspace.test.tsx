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

  it('navigates a Line in Learn Mode with the keyboard and board controls, records it learned, and hands off to Analysis', async () => {
    const user = userEvent.setup();
    render(<OpeningsWorkspace />);

    const italian = screen.getByRole('article', { name: 'Italian Game' });
    await user.click(within(italian).getByRole('button', { name: /open opening course/i }));
    expect(screen.getByRole('heading', { level: 1, name: 'Italian Game' })).toBeInTheDocument();

    await user.keyboard('{ArrowRight}');
    const explanation = screen.getByRole('region', { name: 'Move explanation' });
    expect(explanation).toHaveTextContent('1. e4');
    expect(explanation).toHaveTextContent('Claims the centre and opens lines');

    const toolbar = screen.getByRole('toolbar', { name: 'Board controls' });
    const navigation = screen.getByRole('group', { name: 'Move navigation' });
    expect(toolbar).toContainElement(navigation);
    await user.click(within(navigation).getByRole('button', { name: 'Go to end' }));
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

  it('jumps to the end of the Model Game from the board controls', async () => {
    const user = userEvent.setup();
    render(<OpeningsWorkspace />);

    const italian = screen.getByRole('article', { name: 'Italian Game' });
    await user.click(within(italian).getByRole('button', { name: /open opening course/i }));
    await user.click(screen.getByRole('button', { name: 'Model Game' }));

    const toolbar = screen.getByRole('toolbar', { name: 'Board controls' });
    const navigation = screen.getByRole('group', { name: 'Move navigation' });
    expect(toolbar).toContainElement(navigation);
    const end = within(navigation).getByRole('button', { name: 'Go to end' });
    await user.click(end);

    expect(screen.getByRole('region', { name: 'Move explanation' })).toHaveTextContent('20. Qf7#');
    expect(end).toBeDisabled();
  });

  it('switches a Black Opening Course into Drill Mode with the board oriented to Black', async () => {
    const user = userEvent.setup();
    render(<OpeningsWorkspace />);

    const caroKann = screen.getByRole('article', { name: 'Caro-Kann Defense' });
    await user.click(within(caroKann).getByRole('button', { name: /open opening course/i }));
    await user.click(screen.getByRole('button', { name: 'Drill Mode' }));

    expect(screen.queryByRole('group', { name: 'Move navigation' })).not.toBeInTheDocument();
    expect(
      screen.getByRole('region', { name: 'Caro-Kann Defense Drill Mode board' }),
    ).toHaveAttribute('data-orientation', 'black');
    expect(screen.getByRole('status', { name: 'Drill feedback' })).toHaveTextContent(
      'Your move as Black',
    );

    await user.click(screen.getByRole('button', { name: 'Hint' }));
    expect(screen.getByRole('status', { name: 'Drill feedback' })).toHaveTextContent(
      'move the highlighted piece',
    );
  });
});

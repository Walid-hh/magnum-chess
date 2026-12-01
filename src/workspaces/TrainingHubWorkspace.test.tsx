import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../App';
import { DEFAULT_PUZZLE_STATS } from '../domain';
import { createMemoryStorage, setStorageRepository } from '../storage';
import { resetAppStoreForTests, useAppStore } from '../store/useAppStore';
import { blackMistakesReview } from '../test/fixtures/gameReviews';
import { TrainingHubWorkspace } from './TrainingHubWorkspace';

function hubNav(): HTMLElement {
  return screen
    .getByRole('navigation', { name: /workspaces/i })
    .querySelector('button[data-workspace-label="Training Hub"]') as HTMLElement;
}

function seedProgress() {
  setStorageRepository(
    createMemoryStorage({
      openingProgress: [
        {
          courseId: 'italian-game',
          bookmarked: true,
          completedLineIds: ['giuoco-piano-c3-d4'],
          drilledLineIds: [],
          masteredQuizQuestionIds: [],
          lastStudiedAt: '2026-03-01T00:00:00.000Z',
        },
      ],
      puzzleStats: {
        ...DEFAULT_PUZZLE_STATS,
        solvedClean: 3,
        solvedAssisted: 1,
        failedAttempts: 1,
      },
      gameReviews: [blackMistakesReview()],
    }),
  );
}

describe('Training Hub workspace', () => {
  beforeEach(() => {
    window.location.hash = '';
    setStorageRepository(createMemoryStorage());
    resetAppStoreForTests();
  });

  it('welcomes a first-time visitor with empty states instead of zeroed stats', async () => {
    render(<TrainingHubWorkspace />);

    const puzzles = await screen.findByRole('region', { name: 'Puzzles' });
    expect(puzzles).toHaveTextContent('No Puzzles attempted yet');
    expect(within(puzzles).queryByText('Accuracy')).not.toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Opening Courses' })).toHaveTextContent(
      '16 Opening Courses',
    );
    expect(screen.getByRole('region', { name: 'Recent Game Reviews' })).toHaveTextContent(
      'No Game Reviews yet',
    );
  });

  it('shows stored Puzzle, Opening Course and Game Review progress', async () => {
    seedProgress();
    render(<TrainingHubWorkspace />);

    const puzzles = await screen.findByRole('region', { name: 'Puzzles' });
    expect(within(puzzles).getByText('Accuracy').nextSibling).toHaveTextContent('60%');
    expect(screen.getByRole('button', { name: 'Resume Italian Game' })).toHaveTextContent(
      '1/3 learned · 0/3 drilled',
    );
    const review = screen.getByRole('listitem', { name: 'Ann vs Ben' });
    expect(review).toHaveTextContent('White 92.4% · Black 41.7%');
    expect(review).toHaveTextContent('1 Blunder · 1 Mistake');
    expect(within(review).getByRole('button', { name: /Retry Drill/ })).toHaveTextContent('2 left');
  });

  it('hides the decorative Knight and Pawn artwork from assistive technology', async () => {
    render(<TrainingHubWorkspace />);

    expect(await screen.findByTestId('training-hub-artwork')).toHaveAttribute(
      'aria-hidden',
      'true',
    );
  });

  it('shows learned patterns and completed drills and quick-launches a bookmarked Checkmate Pattern', async () => {
    const { checkmateCatalog } = await import('../checkmates');
    const pattern = checkmateCatalog.get('back-rank-mate')!;
    setStorageRepository(
      createMemoryStorage({
        checkmateProgress: [
          {
            patternId: pattern.id,
            learned: true,
            bookmarked: true,
            drilledExerciseIds: [pattern.drill[0]!.id],
            lastStudiedAt: '2026-11-25T10:00:00.000Z',
          },
        ],
      }),
    );
    const user = userEvent.setup();
    render(<TrainingHubWorkspace />);

    const card = await screen.findByRole('region', { name: 'Checkmate Patterns' });
    expect(card).toHaveTextContent(/\b1\s*(?:\/\s*\d+\s*)?(?:patterns?\s+)?learned\b/i);
    expect(card).toHaveTextContent(/\b1\s*(?:\/\s*\d+\s*)?drills?\s+completed\b/i);
    await user.click(within(card).getByRole('button', { name: /back-rank mate/i }));

    expect(useAppStore.getState()).toMatchObject({
      activeWorkspace: 'checkmates',
      handoff: { sourceWorkspace: 'training-hub', patternId: pattern.id },
    });
  });

  it('opens the Checkmate Catalog from the Training Hub without selecting a pattern', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(await screen.findByRole('button', { name: 'Browse Checkmate Catalog' }));
    expect(window.location.hash).toBe('#/checkmates');
    expect(await screen.findByRole('article', { name: 'Back-Rank Mate' })).toBeVisible();
  });

  it.each([
    {
      click: 'Resume Italian Game',
      workspace: 'openings',
      handoff: { courseId: 'italian-game' },
    },
    {
      click: 'Open Game Review Ann vs Ben',
      workspace: 'analysis',
      handoff: { reviewId: 'ann-ben' },
    },
    {
      click: 'Retry Drill · 2 left',
      workspace: 'analysis',
      handoff: { reviewId: 'ann-ben', startRetryDrill: 'black' },
    },
    { click: 'Play Expert Elena', workspace: 'bots', handoff: { botId: 'expert-elena' } },
  ])('resumes "$click" directly in $workspace', async ({ click, workspace, handoff }) => {
    seedProgress();
    const user = userEvent.setup();
    render(<TrainingHubWorkspace />);

    await user.click(await screen.findByRole('button', { name: click }));

    const state = useAppStore.getState();
    expect(state.activeWorkspace).toBe(workspace);
    expect(state.handoff).toMatchObject({ sourceWorkspace: 'training-hub', ...handoff });
    expect(state.handoff?.startRetryDrill).toBe(
      'startRetryDrill' in handoff ? handoff.startRetryDrill : undefined,
    );
  });

  it('lands in the exact Opening Course, Puzzle pack and Bot picked on the Training Hub', async () => {
    seedProgress();
    const user = userEvent.setup();
    render(<App />);

    await user.click(await screen.findByRole('button', { name: 'Open Italian Game' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Italian Game' }),
    ).toBeInTheDocument();

    await user.click(hubNav());
    await user.click(await screen.findByRole('button', { name: 'Solve Classics Puzzles' }));
    expect(await screen.findByRole('button', { name: 'Classic Puzzles' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    await user.click(hubNav());
    await user.click(await screen.findByRole('button', { name: 'Play Expert Elena' }));
    expect(await screen.findByRole('button', { name: /^Expert Elena/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.queryByRole('region', { name: 'Sparring position' })).not.toBeInTheDocument();
  });
});

import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Chess } from 'chess.js';
import { Chessground } from 'chessground';
import type { Key } from 'chessground/types';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildWalkthroughTimeline, checkmateCatalog } from '../checkmates';
import { createMemoryStorage, setStorageRepository } from '../storage';
import { resetAppStoreForTests, useAppStore } from '../store/useAppStore';
import { CheckmatesWorkspace } from './CheckmatesWorkspace';

vi.mock('chessground', { spy: true });

const BACK_RANK = 'back-rank-mate';
const SCHOLARS = 'scholars-mate';

function card(name: string) {
  return within(screen.getByRole('article', { name }));
}

async function openPattern(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.click(card(name).getByRole('button', { name: /open/i }));
}

function boardButton(name: string) {
  return within(screen.getByRole('toolbar', { name: 'Board controls' })).getByRole('button', {
    name,
  });
}

function activeBoard() {
  const ground = vi.mocked(Chessground).mock.results.at(-1)?.value;
  if (!ground) throw new Error('Expected a mounted Chessground board');
  return ground;
}

function playBoardMove(from: Key, to: Key) {
  const after = activeBoard().state.movable.events.after;
  if (!after) throw new Error('Drill Mode must connect Chessground move events');
  act(() => after(from, to, { premove: false }));
}

describe('Checkmate Patterns workspace', () => {
  let storage: ReturnType<typeof createMemoryStorage>;

  beforeEach(() => {
    vi.clearAllMocks();
    window.history.replaceState(null, '', '#/checkmates');
    storage = createMemoryStorage();
    setStorageRepository(storage);
    resetAppStoreForTests();
  });

  it('applies category and Skill Level controls to the catalog', async () => {
    const user = userEvent.setup();
    render(<CheckmatesWorkspace />);

    expect(screen.getByRole('article', { name: "Scholar's Mate" })).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Back-Rank & Corner' }));
    expect(screen.queryByRole('article', { name: "Scholar's Mate" })).not.toBeInTheDocument();
    expect(screen.getByRole('article', { name: 'Back-Rank Mate' })).toBeVisible();
    expect(screen.getByRole('article', { name: 'Arabian Mate' })).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Beginner' }));
    expect(screen.queryByRole('article', { name: 'Arabian Mate' })).not.toBeInTheDocument();
    expect(screen.getByRole('article', { name: 'Back-Rank Mate' })).toBeVisible();
  });

  it('persists a catalog bookmark and restores it after remount for the Bookmarked filter', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<CheckmatesWorkspace />);
    await user.click(card('Back-Rank Mate').getByRole('button', { name: /bookmark/i }));
    await waitFor(async () =>
      expect(await storage.getCheckmateProgress(BACK_RANK)).toMatchObject({ bookmarked: true }),
    );

    unmount();
    render(<CheckmatesWorkspace />);
    await user.click(screen.getByRole('button', { name: 'Bookmarked' }));
    expect(await screen.findByRole('article', { name: 'Back-Rank Mate' })).toBeVisible();
    expect(screen.queryByRole('article', { name: "Scholar's Mate" })).not.toBeInTheDocument();
  });

  it('switches the displayed Learn Mode reference panel', async () => {
    const user = userEvent.setup();
    render(<CheckmatesWorkspace />);
    await openPattern(user, "Scholar's Mate");

    const how = screen.getByRole('tab', { name: /how it works/i });
    expect(how).toHaveAttribute('aria-selected', 'true');
    const howText = screen.getByRole('tabpanel').textContent;
    await user.click(screen.getByRole('tab', { name: /why it works/i }));
    const whyText = screen.getByRole('tabpanel').textContent;
    expect(whyText).not.toBe(howText);
    await user.click(screen.getByRole('tab', { name: /defense.*spotting it early/i }));
    expect(screen.getByRole('tabpanel').textContent).not.toBe(whyText);
  });

  it('automatically persists Learned on the walkthrough mating step', async () => {
    const user = userEvent.setup();
    const timeline = buildWalkthroughTimeline(checkmateCatalog.get(SCHOLARS)!);
    render(<CheckmatesWorkspace />);
    await openPattern(user, "Scholar's Mate");

    for (const position of timeline.positions.slice(1, -1)) {
      await user.click(boardButton('Next move'));
      expect(screen.getByRole('region', { name: /learn mode board/i })).toHaveAttribute(
        'data-fen',
        position.fen,
      );
    }
    expect((await storage.getCheckmateProgress(SCHOLARS))?.learned ?? false).toBe(false);

    await user.click(boardButton('Next move'));
    await waitFor(async () =>
      expect(await storage.getCheckmateProgress(SCHOLARS)).toMatchObject({ learned: true }),
    );
  });

  it('shows wrong-move feedback and the Hint Ladder before persisting a solved exercise', async () => {
    const user = userEvent.setup();
    const exercise = checkmateCatalog.get(BACK_RANK)!.drill[0]!;
    const chess = new Chess(exercise.startFen);
    const firstMove = new Chess(exercise.startFen).move(exercise.solution[0]!);
    const wrong = chess
      .moves({ verbose: true })
      .find((move) => move.san !== firstMove.san && !move.san.endsWith('#') && !move.promotion)!;
    render(<CheckmatesWorkspace />);
    await openPattern(user, 'Back-Rank Mate');
    await user.click(screen.getByRole('button', { name: 'Drill Mode' }));

    playBoardMove(wrong.from, wrong.to);
    const board = screen.getByRole('region', { name: /drill mode board/i });
    expect(screen.getByRole('status', { name: /drill feedback/i })).toHaveTextContent(
      /wrong|try again|not quite/i,
    );
    expect(board).toHaveAttribute('data-fen', chess.fen());
    expect((await storage.getCheckmateProgress(BACK_RANK))?.drilledExerciseIds ?? []).toEqual([]);

    await user.click(screen.getByRole('button', { name: /hint/i }));
    expect(screen.getByText(/\bconcept\b/i)).toBeVisible();
    expect(activeBoard().state.drawable.autoShapes).toEqual([]);
    await user.click(screen.getByRole('button', { name: /hint/i }));
    expect(
      activeBoard().state.drawable.autoShapes.map(
        ({ orig, dest }: { orig: string; dest?: string }) => [orig, dest],
      ),
    ).toEqual([[firstMove.from, undefined]]);
    await user.click(screen.getByRole('button', { name: /hint/i }));
    expect(board).toHaveAttribute(
      'data-arrows',
      expect.stringContaining(firstMove.from + firstMove.to),
    );

    for (const [ply, san] of exercise.solution.entries()) {
      const move = chess.move(san);
      if (ply % 2 === 0) playBoardMove(move.from, move.to);
    }
    await waitFor(async () =>
      expect(await storage.getCheckmateProgress(BACK_RANK)).toMatchObject({
        drilledExerciseIds: [exercise.id],
      }),
    );
  });

  async function openDeflectionDrill() {
    const user = userEvent.setup();
    const workspace = render(<CheckmatesWorkspace />);
    await openPattern(user, 'Back-Rank Mate');
    await user.click(screen.getByRole('button', { name: 'Drill Mode' }));
    await user.click(screen.getByRole('button', { name: 'Exercise 2' }));
    return workspace;
  }

  it('plays the opponent reply cue after an immediate follow-up mating move', async () => {
    await openDeflectionDrill();
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play');
    vi.useFakeTimers();
    try {
      playBoardMove('d2', 'd8');
      act(() => vi.advanceTimersByTime(100));
      await act(async () => playBoardMove('d1', 'd8'));
      expect(screen.getByRole('region', { name: 'Exercise complete' })).toBeVisible();

      play.mockClear();
      act(() => vi.advanceTimersByTime(149));
      expect(play).not.toHaveBeenCalled();
      act(() => vi.advanceTimersByTime(1));
      expect(play).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
      play.mockRestore();
    }
  });

  it.each(['Restart', 'unmount'])('cancels a pending opponent reply cue on %s', async (action) => {
    const { unmount } = await openDeflectionDrill();
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play');
    vi.useFakeTimers();
    try {
      playBoardMove('d2', 'd8');
      if (action === 'Restart') {
        fireEvent.click(screen.getByRole('button', { name: 'Restart' }));
      } else {
        unmount();
      }

      play.mockClear();
      act(() => vi.advanceTimersByTime(250));
      expect(play).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
      play.mockRestore();
    }
  });

  it('resumes Drill Mode at the first unsolved exercise when reopening a pattern', async () => {
    await storage.saveCheckmateProgress({
      patternId: BACK_RANK,
      bookmarked: false,
      learned: false,
      drilledExerciseIds: ['back-rank-open-file'],
    });
    const user = userEvent.setup();
    render(<CheckmatesWorkspace />);

    await openPattern(user, 'Back-Rank Mate');
    await user.click(screen.getByRole('button', { name: 'Checkmate Catalog' }));
    await openPattern(user, 'Back-Rank Mate');
    await user.click(screen.getByRole('button', { name: 'Drill Mode' }));

    expect(screen.getByRole('button', { name: 'Exercise 2' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('region', { name: /drill mode board/i })).toHaveAttribute(
      'data-fen',
      '2r3k1/5ppp/8/8/8/8/3Q1PPP/3R2K1 w - - 0 1',
    );
  });

  it('switches to the first unsolved exercise when progress loads after Drill Mode opens', async () => {
    const firstExercise = checkmateCatalog.get(BACK_RANK)!.drill[0]!;
    type ProgressList = Awaited<ReturnType<typeof storage.listCheckmateProgress>>;
    let resolveProgress!: (items: ProgressList) => void;
    const promise = new Promise<ProgressList>((resolve) => {
      resolveProgress = resolve;
    });
    vi.spyOn(storage, 'listCheckmateProgress').mockReturnValueOnce(promise);
    const user = userEvent.setup();
    render(<CheckmatesWorkspace />);

    await openPattern(user, 'Back-Rank Mate');
    await user.click(screen.getByRole('button', { name: 'Drill Mode' }));
    expect(screen.getByRole('button', { name: 'Exercise 1' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    await act(async () => {
      resolveProgress([
        {
          patternId: BACK_RANK,
          bookmarked: false,
          learned: false,
          drilledExerciseIds: [firstExercise.id],
        },
      ]);
    });

    expect(screen.getByRole('button', { name: 'Exercise 2' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('hands off the playable black-side exercise setup to Practice vs Bot after checkmate', async () => {
    const user = userEvent.setup();
    render(<CheckmatesWorkspace />);
    await openPattern(user, 'Epaulette Mate');
    await user.click(screen.getByRole('button', { name: 'Drill Mode' }));
    await user.click(screen.getByRole('button', { name: 'Exercise 2' }));

    playBoardMove('g5', 'e3');
    expect(screen.getByRole('region', { name: 'Exercise complete' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Practice vs Bot' }));

    expect(useAppStore.getState()).toMatchObject({
      activeWorkspace: 'bots',
      handoff: {
        sourceWorkspace: 'checkmates',
        fen: '6k1/pp3ppp/8/6q1/8/8/PPP4P/3RKR2 b - - 0 1',
        orientation: 'black',
      },
    });
  });

  it.each([
    ['Open in Analysis', 'analysis'],
    ['Practice vs Bot', 'bots'],
  ])('hands off the current walkthrough position with %s', async (label, workspace) => {
    const user = userEvent.setup();
    render(<CheckmatesWorkspace />);
    await openPattern(user, "Scholar's Mate");
    const before = screen
      .getByRole('region', { name: /learn mode board/i })
      .getAttribute('data-fen');
    await user.click(boardButton('Next move'));
    const fen = screen.getByRole('region', { name: /learn mode board/i }).getAttribute('data-fen');
    expect(fen).not.toBe(before);

    await user.click(screen.getByRole('button', { name: label }));
    expect(useAppStore.getState()).toMatchObject({
      activeWorkspace: workspace,
      handoff: { sourceWorkspace: 'checkmates', fen },
    });
  });

  it.each(['Learn Mode', 'Drill Mode'])(
    'wires the two independent coordinate preferences in %s',
    async (mode) => {
      const user = userEvent.setup();
      render(<CheckmatesWorkspace />);
      await openPattern(user, 'Back-Rank Mate');
      if (mode === 'Drill Mode') await user.click(screen.getByRole('button', { name: mode }));

      const toolbar = within(screen.getByRole('toolbar', { name: 'Board controls' }));
      const coords = () =>
        toolbar.getByRole('button', { name: /^(coords|(hide|show) coordinates)$/i });
      const square = () => toolbar.getByRole('button', { name: /square coord/i });
      const board = screen.getByRole('region', { name: /(?:learn|drill) mode board/i });
      const expectToggles = (edge: boolean, perSquare: boolean) => {
        expect(board).toHaveAttribute('data-coordinates', edge ? 'on' : 'off');
        expect(board).toHaveAttribute('data-square-coordinates', perSquare ? 'on' : 'off');
        expect(coords()).toHaveAttribute('aria-pressed', String(edge));
        expect(square()).toHaveAttribute('aria-pressed', String(perSquare));
      };

      expectToggles(true, false);
      await user.click(square());
      expectToggles(true, true);
      await user.click(coords());
      expectToggles(false, true);
      await user.click(square());
      expectToggles(false, false);
    },
  );
});

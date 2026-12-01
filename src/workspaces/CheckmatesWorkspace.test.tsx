import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Chess } from 'chess.js';
import { Chessground } from 'chessground';
import type { Key } from 'chessground/types';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buildWalkthroughTimeline,
  checkmateCatalog,
  createCheckmateCatalog,
  type CheckmatePattern,
} from '../checkmates';
import { FakeEngineAdapter, fakeLine, type EngineAdapter } from '../engine';
import { createMemoryStorage, setStorageRepository } from '../storage';
import { resetAppStoreForTests, useAppStore } from '../store/useAppStore';
import { CheckmatesWorkspace } from './CheckmatesWorkspace';

vi.mock('chessground', { spy: true });

const BACK_RANK = 'back-rank-mate';
const SCHOLARS = 'scholars-mate';
const QUEEN_MATE = 'queen-and-king-mate';
const LIVE_START = '7k/4Q3/5K2/8/8/8/8/8 w - - 0 1';
const STALEMATE_FEN = '7k/5Q2/5K2/8/8/8/8/8 b - - 1 1';
const AFTER_KG8 = '6k1/3Q4/5K2/8/8/8/8/8 w - - 2 2';

function defenderReply(uci: string) {
  return [fakeLine(1, { mate: -1 }, [uci])];
}

function drillBoard() {
  return screen.getByRole('region', { name: 'Queen & King Mate Drill Mode board' });
}

function drillFeedback() {
  return screen.getByRole('status', { name: 'Drill feedback' });
}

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

  it('filters Endgame Checkmates without losing Ladder Mate progress', async () => {
    const user = userEvent.setup();
    await storage.saveCheckmateProgress({
      patternId: 'ladder-mate',
      bookmarked: false,
      learned: true,
      drilledExerciseIds: ['ladder-last-rung'],
    });
    render(<CheckmatesWorkspace />);
    await user.click(screen.getByRole('button', { name: 'Endgame Checkmates' }));

    const names = [
      'Ladder Mate',
      'Queen & King Mate',
      'Rook & King Mate',
      'Two Bishops Mate',
      'Bishop & Knight Mate',
    ];
    expect(screen.getAllByRole('article')).toHaveLength(5);
    for (const name of names) {
      expect(screen.getByRole('article', { name })).toBeVisible();
    }
    expect(await card('Ladder Mate').findByText('Learned · 1 / 3 exercises drilled')).toBeVisible();
  });

  it('persists Queen & King Mate Learn Mode without a Model Game tab', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<CheckmatesWorkspace />);
    await openPattern(user, 'Queen & King Mate');
    expect(screen.queryByRole('tab', { name: 'Model Game' })).not.toBeInTheDocument();

    await user.click(boardButton('Go to end'));
    await waitFor(async () =>
      expect(await storage.getCheckmateProgress(QUEEN_MATE)).toMatchObject({ learned: true }),
    );
    unmount();
    render(<CheckmatesWorkspace />);
    expect(
      await card('Queen & King Mate').findByText('Learned · 0 / 3 exercises drilled'),
    ).toBeVisible();
  });

  it('persists a catalog bookmark and restores it after remount for the Bookmarked filter', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<CheckmatesWorkspace />);
    const bookmark = () => card('Back-Rank Mate').getByRole('button', { name: /bookmark/i });
    expect.soft(bookmark()).toHaveAttribute('aria-pressed', 'false');
    await user.click(bookmark());
    await waitFor(async () =>
      expect(await storage.getCheckmateProgress(BACK_RANK)).toMatchObject({ bookmarked: true }),
    );
    expect.soft(bookmark()).toHaveAttribute('aria-pressed', 'true');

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
    if ('mode' in exercise && exercise.mode === 'live') {
      throw new Error('Expected Back-Rank Mate exercise 1 to be scripted');
    }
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
    const ladder = within(screen.getByRole('region', { name: 'Hint Ladder' }));
    expect(within(ladder.getByRole('listitem')).getByText('Concept')).toBeVisible();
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

  it('marks the current Hint Ladder step and clears it when switching exercises', async () => {
    const user = userEvent.setup();
    render(<CheckmatesWorkspace />);
    await openPattern(user, 'Back-Rank Mate');
    await user.click(screen.getByRole('button', { name: 'Drill Mode' }));

    const ladder = within(screen.getByRole('region', { name: 'Hint Ladder' }));
    const steps = () => ladder.getByRole('group', { name: 'Hint steps' });
    const currentSteps = () => Array.from(steps().querySelectorAll('[aria-current="step"]'));

    for (const [button, step] of [
      ['Hint', '1 Concept'],
      ['Next hint', '2 Piece'],
      ['Next hint', '3 Move'],
    ] as const) {
      await user.click(ladder.getByRole('button', { name: button }));
      expect(currentSteps()).toEqual([within(steps()).getByText(step)]);
    }

    await user.click(screen.getByRole('button', { name: 'Exercise 2' }));
    expect(currentSteps()).toHaveLength(0);
  });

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

  it('hands off the playable black-side exercise setup to Bot sparring after checkmate', async () => {
    const user = userEvent.setup();
    render(<CheckmatesWorkspace />);
    await openPattern(user, 'Epaulette Mate');
    await user.click(screen.getByRole('button', { name: 'Drill Mode' }));
    await user.click(screen.getByRole('button', { name: 'Exercise 2' }));

    playBoardMove('g5', 'e3');
    expect(screen.getByRole('region', { name: 'Exercise complete' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: /vs\.? bot/i }));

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
    ['Spar vs. Bot', 'bots'],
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

describe('live Checkmate Pattern Drill Mode', () => {
  let storage: ReturnType<typeof createMemoryStorage>;
  let catalogSpies: { mockRestore(): void }[] = [];

  beforeEach(() => {
    window.history.replaceState(null, '', '#/checkmates');
    storage = createMemoryStorage();
    setStorageRepository(storage);
    resetAppStoreForTests();
  });

  afterEach(() => {
    catalogSpies.forEach((spy) => spy.mockRestore());
    catalogSpies = [];
  });

  async function openLiveDrill(engine: EngineAdapter | null, startFen = LIVE_START) {
    // Supply authored positions at the catalog boundary so the UI cases can control the
    // half-move clock and legal defender replies independently of the shipped curriculum.
    const base = checkmateCatalog.get(BACK_RANK)!;
    const live = {
      id: 'queen-live-fixture',
      mode: 'live',
      title: 'Near the edge',
      instructions: 'Mate with your queen and king.',
      side: 'white',
      startFen,
      conceptHint: 'Shrink the box before bringing up the king.',
    };
    const fixture = {
      ...base,
      id: QUEEN_MATE,
      name: 'Queen & King Mate',
      drill: [base.drill[0], live, base.drill[1]],
    } as unknown as CheckmatePattern; // Live exercises extend the authored schema in this spec.
    const catalog = createCheckmateCatalog([fixture]);
    catalogSpies = [
      vi.spyOn(checkmateCatalog, 'get').mockImplementation(catalog.get),
      vi.spyOn(checkmateCatalog, 'filter').mockImplementation(catalog.filter),
    ];

    const user = userEvent.setup();
    const workspace = render(<CheckmatesWorkspace engineFactory={() => engine} />);
    await openPattern(user, 'Queen & King Mate');
    await user.click(screen.getByRole('button', { name: 'Drill Mode' }));
    await user.click(screen.getByRole('button', { name: 'Exercise 2' }));
    expect(drillBoard()).toHaveAttribute('data-fen', startFen);
    return { ...workspace, user };
  }

  it('plays a legal mating line against the injected defender and restores the Catalog count', async () => {
    const engine = new FakeEngineAdapter({
      positions: {
        '7k/8/5K2/4Q3/8/8/8/8 b - - 1 1': defenderReply('h8h7'),
        '8/7k/5K2/6Q1/8/8/8/8 b - - 3 2': defenderReply('h7h8'),
      },
    });
    const { unmount } = await openLiveDrill(engine);

    // After Qe5 the defender can choose Kh7 or Kg8. The injected engine chooses Kh7.
    playBoardMove('e7', 'e5');
    await waitFor(() =>
      expect(drillBoard()).toHaveAttribute('data-fen', '8/7k/5K2/4Q3/8/8/8/8 w - - 2 2'),
    );
    playBoardMove('e5', 'g5');
    await waitFor(() =>
      expect(drillBoard()).toHaveAttribute('data-fen', '7k/8/5K2/6Q1/8/8/8/8 w - - 4 3'),
    );
    expect(engine.calls.map(({ fen }) => fen)).toEqual([
      '7k/8/5K2/4Q3/8/8/8/8 b - - 1 1',
      '8/7k/5K2/6Q1/8/8/8/8 b - - 3 2',
    ]);
    playBoardMove('g5', 'g7');
    expect(await screen.findByRole('region', { name: 'Exercise complete' })).toBeVisible();
    await waitFor(async () =>
      expect(await storage.getCheckmateProgress(QUEEN_MATE)).toMatchObject({
        drilledExerciseIds: ['queen-live-fixture'],
      }),
    );

    unmount();
    render(<CheckmatesWorkspace />);
    expect(
      await card('Queen & King Mate').findByText('Not learned yet · 1 / 3 exercises drilled'),
    ).toBeVisible();
  });

  it('takes back a player and defender pair and restarts the exercise after replay', async () => {
    const { user } = await openLiveDrill(
      new FakeEngineAdapter({ fallback: defenderReply('h8g8') }),
    );
    const takeBack = screen.getByRole('button', { name: 'Take back' });
    expect(takeBack).toBeDisabled();

    playBoardMove('e7', 'd7');
    await waitFor(() => expect(drillBoard()).toHaveAttribute('data-fen', AFTER_KG8));
    await user.click(takeBack);
    expect(drillBoard()).toHaveAttribute('data-fen', LIVE_START);
    expect(takeBack).toBeDisabled();

    playBoardMove('e7', 'd7');
    await waitFor(() => expect(drillBoard()).toHaveAttribute('data-fen', AFTER_KG8));
    await user.click(screen.getByRole('button', { name: 'Restart' }));
    expect(drillBoard()).toHaveAttribute('data-fen', LIVE_START);
  });

  it.each([
    {
      name: 'stalemate',
      startFen: LIVE_START,
      turns: [{ from: 'e7', to: 'f7' }],
      finalFen: STALEMATE_FEN,
      reason: /stalemate/i,
      recovery: 'Take back',
    },
    {
      name: 'insufficient material',
      startFen: LIVE_START,
      turns: [{ from: 'e7', to: 'h7', reply: 'h8h7' }],
      finalFen: '8/7k/5K2/8/8/8/8/8 w - - 0 2',
      reason: /insufficient material/i,
      recovery: 'Restart',
    },
    {
      name: 'threefold repetition',
      startFen: LIVE_START,
      turns: [
        { from: 'e7', to: 'd7', reply: 'h8g8', position: AFTER_KG8 },
        { from: 'd7', to: 'e7', reply: 'g8h8', position: '7k/4Q3/5K2/8/8/8/8/8 w - - 4 3' },
        { from: 'e7', to: 'd7', reply: 'h8g8', position: '6k1/3Q4/5K2/8/8/8/8/8 w - - 6 4' },
        { from: 'd7', to: 'e7', reply: 'g8h8' },
      ],
      finalFen: '7k/4Q3/5K2/8/8/8/8/8 w - - 8 5',
      reason: /threefold repetition/i,
      recovery: 'Restart',
    },
    {
      name: '50-move draw',
      startFen: '7k/4Q3/5K2/8/8/8/8/8 w - - 99 1',
      turns: [{ from: 'e7', to: 'd7' }],
      finalFen: '7k/3Q4/5K2/8/8/8/8/8 b - - 100 1',
      reason: /(?:50|fifty).move/i,
      recovery: 'Restart',
    },
  ] satisfies {
    name: string;
    startFen: string;
    turns: { from: Key; to: Key; reply?: string; position?: string }[];
    finalFen: string;
    reason: RegExp;
    recovery: string;
  }[])(
    'shows retryable $name feedback without awarding completion',
    async ({ startFen, turns, finalFen, reason, recovery }) => {
      let reply: string | undefined;
      const engine = new FakeEngineAdapter({ fallback: () => (reply ? defenderReply(reply) : []) });
      const { user } = await openLiveDrill(engine, startFen);

      for (const turn of turns) {
        reply = 'reply' in turn ? turn.reply : undefined;
        playBoardMove(turn.from, turn.to);
        if ('position' in turn && turn.position) {
          await waitFor(() => expect(drillBoard()).toHaveAttribute('data-fen', turn.position));
        }
      }
      await waitFor(() => expect(drillFeedback()).toHaveTextContent(reason));
      expect(drillBoard()).toHaveAttribute('data-fen', finalFen);
      expect(screen.queryByRole('region', { name: 'Exercise complete' })).not.toBeInTheDocument();
      expect((await storage.getCheckmateProgress(QUEEN_MATE))?.drilledExerciseIds ?? []).toEqual(
        [],
      );

      await user.click(screen.getByRole('button', { name: recovery }));
      expect(drillBoard()).toHaveAttribute('data-fen', startFen);
      expect(drillFeedback()).not.toHaveTextContent(reason);
    },
  );

  it('hands off the stalemate to Analysis and the exercise setup to Bot sparring', async () => {
    const { user } = await openLiveDrill(null);
    playBoardMove('e7', 'f7');
    expect(drillFeedback()).toHaveTextContent(/stalemate/i);

    await user.click(screen.getByRole('button', { name: 'Open in Analysis' }));
    expect(useAppStore.getState()).toMatchObject({
      activeWorkspace: 'analysis',
      handoff: { sourceWorkspace: 'checkmates', fen: STALEMATE_FEN },
    });

    await user.click(screen.getByRole('button', { name: /vs\.? bot/i }));
    expect(useAppStore.getState()).toMatchObject({
      activeWorkspace: 'bots',
      handoff: { sourceWorkspace: 'checkmates', fen: LIVE_START },
    });
  });

  it('reveals dynamic Hint Ladder cues in order and clears them on a move and Take back', async () => {
    const engine = new FakeEngineAdapter({
      positions: {
        [LIVE_START]: defenderReply('f6g6'),
        [AFTER_KG8]: defenderReply('d7g7'),
      },
      fallback: defenderReply('h8g8'),
    });
    const { user } = await openLiveDrill(engine);
    const ladder = within(screen.getByRole('region', { name: 'Hint Ladder' }));
    const hint = (name: string) => user.click(ladder.getByRole('button', { name }));
    const shapes = () => activeBoard().state.drawable.autoShapes;

    await hint('Hint');
    expect(ladder.getByRole('listitem')).toHaveTextContent('Shrink the box');
    expect(shapes()).toEqual([]);
    await hint('Next hint');
    expect(await ladder.findByText(/king.*f6/i)).toBeVisible();
    expect(shapes()).toEqual([{ orig: 'f6', brush: 'blue' }]);
    await hint('Next hint');
    expect(await ladder.findByText(/\bKg6\b/)).toBeVisible();
    expect(shapes()).toEqual(expect.arrayContaining([{ orig: 'f6', dest: 'g6', brush: 'green' }]));

    playBoardMove('e7', 'd7');
    await waitFor(() => expect(drillBoard()).toHaveAttribute('data-fen', AFTER_KG8));
    expect(ladder.queryAllByRole('listitem')).toHaveLength(0);
    expect(shapes()).toEqual([]);

    await hint('Hint');
    await hint('Next hint');
    expect(await ladder.findByText(/queen.*d7/i)).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Take back' }));
    expect(ladder.queryAllByRole('listitem')).toHaveLength(0);
    expect(shapes()).toEqual([]);
  });

  it('keeps defender replies and dynamic hints playable without an engine', async () => {
    const { user } = await openLiveDrill(null);
    // Qf8+ forces Kh7. From there the fallback should find mate in one with Qg7#.
    playBoardMove('e7', 'f8');
    await waitFor(() =>
      expect(drillBoard()).toHaveAttribute('data-fen', '5Q2/7k/5K2/8/8/8/8/8 w - - 2 2'),
    );
    const ladder = within(screen.getByRole('region', { name: 'Hint Ladder' }));
    await user.click(ladder.getByRole('button', { name: 'Hint' }));
    await user.click(ladder.getByRole('button', { name: 'Next hint' }));
    expect(await ladder.findByText(/queen.*f8/i)).toBeVisible();
    await user.click(ladder.getByRole('button', { name: 'Next hint' }));
    expect(await ladder.findByText(/Qg7#/)).toBeVisible();
    playBoardMove('f8', 'g7');
    expect(await screen.findByRole('region', { name: 'Exercise complete' })).toBeVisible();
  });

  it.each(['Take back', 'Restart', 'Exercise 3', 'unmount'])(
    'cancels a pending defender search on %s',
    async (action) => {
      const engine = new FakeEngineAdapter({ manual: true, fallback: defenderReply('h8g8') });
      const { user, unmount } = await openLiveDrill(engine);
      playBoardMove('e7', 'd7');
      await waitFor(() => expect(engine.isSearching).toBe(true));

      if (action === 'unmount') {
        unmount();
        expect(engine.disposed).toBe(true);
      } else {
        await user.click(screen.getByRole('button', { name: action }));
      }

      // The adapter resolves even cancelled searches with their last line.
      expect(engine.isSearching).toBe(false);
      await act(async () => engine.finish());
      if (action !== 'unmount') {
        const expected =
          action === 'Exercise 3' ? '2r3k1/5ppp/8/8/8/8/3Q1PPP/3R2K1 w - - 0 1' : LIVE_START;
        expect(drillBoard()).toHaveAttribute('data-fen', expected);
      }
    },
  );
});

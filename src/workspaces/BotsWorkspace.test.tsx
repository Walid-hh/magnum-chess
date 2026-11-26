import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Chessground } from 'chessground';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { StockfishBotEngine } from '../bots';
import { STARTING_FEN } from '../domain';
import { FakeEngineAdapter, fakeLine } from '../engine';
import { createMemoryStorage, setStorageRepository } from '../storage';
import { resetAppStoreForTests, useAppStore } from '../store/useAppStore';
import { AnalysisWorkspace } from './AnalysisWorkspace';
import { BotsWorkspace } from './BotsWorkspace';

vi.mock('chessground', { spy: true });

const AFTER_E4 = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';
const AFTER_E4_E5 = 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2';
const AFTER_NF3 = 'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2';
const AFTER_NC6 = 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3';

/** Bot engine whose Bot plays the scripted move for each position. */
function scriptedBotEngine(positions: Record<string, string>) {
  const fake = new FakeEngineAdapter({
    positions: Object.fromEntries(
      Object.entries(positions).map(([fen, uci]) => [fen, [fakeLine(1, { cp: 0 }, [uci])]]),
    ),
  });
  return new StockfishBotEngine(fake, { random: () => 0.99 });
}

async function playFromOpeningHandoff() {
  vi.useFakeTimers();
  useAppStore.getState().setHandoff({
    fen: AFTER_E4_E5,
    pgn: '1. e4 e5',
    orientation: 'white',
    sourceWorkspace: 'openings',
  });
  const engine = scriptedBotEngine({ [AFTER_NF3]: 'b8c6' });
  render(<BotsWorkspace botEngineFactory={() => engine} />);
  fireEvent.click(screen.getByRole('button', { name: 'White' }));
  fireEvent.click(screen.getByRole('button', { name: /start match/i }));

  // Use the real board's selection API because jsdom cannot produce trusted pointer events.
  const ground = vi.mocked(Chessground).mock.results.at(-1)!.value;
  await act(async () => {
    ground.selectSquare('g1');
    ground.selectSquare('f3');
    await vi.advanceTimersByTimeAsync(1);
  });

  const board = screen.getByRole('region', { name: 'Bot game board' });
  expect(board).toHaveAttribute('data-fen', AFTER_NC6);
  const navigation = within(screen.getByRole('toolbar', { name: 'Board controls' })).getByRole(
    'group',
    { name: 'Move navigation' },
  );
  const clickNavigation = (name: string) =>
    fireEvent.click(within(navigation).getByRole('button', { name }));
  return { board, ground, clickNavigation };
}

describe('Bots workspace', () => {
  beforeEach(() => {
    setStorageRepository(createMemoryStorage());
    resetAppStoreForTests();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it('starts sparring from a handed-off Opening Course Line position and history', async () => {
    const user = userEvent.setup();
    useAppStore.getState().setHandoff({
      fen: AFTER_E4_E5,
      pgn: '1. e4 e5',
      orientation: 'white',
      sourceWorkspace: 'openings',
      label: 'Italian Game — Giuoco Piano',
    });
    const engine = scriptedBotEngine({ [AFTER_E4_E5]: 'g1f3' });
    render(<BotsWorkspace botEngineFactory={() => engine} />);

    expect(screen.getByRole('region', { name: 'Sparring position' })).toHaveTextContent(
      'Italian Game — Giuoco Piano',
    );
    expect(useAppStore.getState().handoff).toBeNull();
    expect(screen.getByRole('button', { name: /^Club Clara/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    await user.click(screen.getByRole('button', { name: 'Black' }));
    await user.click(screen.getByRole('button', { name: /start match/i }));

    expect(await screen.findByRole('status')).toHaveTextContent('Your move.');
    const rows = within(screen.getByRole('list', { name: 'Move list' })).getAllByRole('listitem');
    expect(rows.map((row) => row.textContent)).toEqual(['1. e4 e5', '2. Nf3 ']);
  });

  it('scrubs Bot history with board controls and arrow keys while preserving the Move List', async () => {
    const { board, ground, clickNavigation } = await playFromOpeningHandoff();
    const moves = within(screen.getByRole('list', { name: 'Move list' }));

    clickNavigation('Previous move');
    expect(board).toHaveAttribute('data-fen', AFTER_NF3);
    fireEvent.keyDown(document.body, { key: 'ArrowLeft' });
    expect(board).toHaveAttribute('data-fen', AFTER_E4_E5);
    ground.selectSquare('g1');
    expect(ground.state.selected).toBeUndefined();

    fireEvent.keyDown(document.body, { key: 'ArrowRight' });
    expect(board).toHaveAttribute('data-fen', AFTER_NF3);
    clickNavigation('Go to start');
    expect(board).toHaveAttribute('data-fen', STARTING_FEN);
    expect(moves.getAllByRole('listitem').map((row) => row.textContent)).toEqual([
      '1. e4 e5',
      '2. Nf3 Nc6',
    ]);
    clickNavigation('Next move');
    expect(board).toHaveAttribute('data-fen', AFTER_E4);
    clickNavigation('Go to end');
    expect(board).toHaveAttribute('data-fen', AFTER_NC6);
    ground.selectSquare('b1');
    expect(ground.state.selected).toBe('b1');
  });

  it.each(['Takeback', 'Rematch'])(
    'returns to live Bot play after %s during review',
    async (action) => {
      const { board, ground, clickNavigation } = await playFromOpeningHandoff();

      clickNavigation('Go to start');
      expect(board).toHaveAttribute('data-fen', STARTING_FEN);
      fireEvent.click(screen.getByRole('button', { name: action }));

      expect(board).toHaveAttribute('data-fen', AFTER_E4_E5);
      ground.selectSquare('g1');
      expect(ground.state.selected).toBe('g1');
    },
  );

  it('hands a finished Bot game to Analysis for Game Review', async () => {
    const user = userEvent.setup();
    const engine = scriptedBotEngine({ [STARTING_FEN]: 'e2e4' });
    const { unmount } = render(<BotsWorkspace botEngineFactory={() => engine} />);

    await user.click(screen.getByRole('button', { name: 'Black' }));
    await user.click(screen.getByRole('button', { name: /start match/i }));
    expect(await screen.findByText('Your move.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Resign' }));
    expect(screen.getByRole('status')).toHaveTextContent('Club Clara won by resignation.');
    await user.click(screen.getByRole('button', { name: 'Analyze / Game Review' }));

    const state = useAppStore.getState();
    expect(state.activeWorkspace).toBe('analysis');
    expect(state.handoff).toMatchObject({
      fen: AFTER_E4,
      orientation: 'black',
      sourceWorkspace: 'bots',
    });
    expect(state.handoff?.pgn).toMatch(/\n1\. e4 1-0$/);

    unmount();
    render(
      <AnalysisWorkspace
        engineFactory={() => new FakeEngineAdapter()}
        reviewEngineFactory={() => new FakeEngineAdapter()}
      />,
    );
    expect(screen.getByRole('button', { name: '1. e4' })).toBeInTheDocument();
    expect(await screen.findByRole('region', { name: 'Game Review summary' })).toBeInTheDocument();
  });

  it('sends the Analysis board position and the moves leading to it to Bots via Spar vs. Bot', async () => {
    const user = userEvent.setup();
    render(<AnalysisWorkspace engineFactory={() => new FakeEngineAdapter()} />);

    await user.type(
      screen.getByLabelText('Paste a PGN game or a FEN position'),
      '1. e4 e5 2. Nf3 Nc6',
    );
    await user.click(screen.getByRole('button', { name: 'Load' }));
    await user.click(screen.getByRole('button', { name: 'e5' }));
    await user.click(screen.getByRole('button', { name: 'Spar vs. Bot' }));

    const state = useAppStore.getState();
    expect(state.activeWorkspace).toBe('bots');
    expect(state.handoff).toMatchObject({ fen: AFTER_E4_E5, sourceWorkspace: 'analysis' });
    expect(state.handoff?.pgn).toMatch(/\n1\. e4 e5 \*$/);
  });
});

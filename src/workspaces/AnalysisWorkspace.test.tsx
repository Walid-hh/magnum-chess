import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Chess } from 'chess.js';
import { Chessground } from 'chessground';
import type { Key } from 'chessground/types';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { STARTING_FEN, type GameReviewRecord } from '../domain';
import { FakeEngineAdapter, fakeLine } from '../engine';
import { ImportError, type GameImportAdapter, type ImportPlatform } from '../import';
import { loadTrainingHubProgress } from '../hub/progressSummary';
import * as sound from '../lib/sound';
import { createMemoryStorage, setStorageRepository } from '../storage';
import { resetAppStoreForTests, useAppStore } from '../store/useAppStore';
import { AnalysisWorkspace } from './AnalysisWorkspace';

vi.mock('chessground', { spy: true });

const AFTER_E4 = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';

function renderWorkspace(engine: FakeEngineAdapter, gameImportAdapter?: GameImportAdapter) {
  return render(
    <AnalysisWorkspace
      engineFactory={() => engine}
      {...(gameImportAdapter ? { gameImportAdapter } : {})}
      reviewEngineFactory={() =>
        new FakeEngineAdapter({ fallback: [fakeLine(1, { cp: 20 }, ['a2a3'])] })
      }
    />,
  );
}

const currentFen = () => screen.getByText(/^[rnbqkpRNBQKP1-8/]+ [wb] /).textContent;
const currentFenOnBoard = (board: HTMLElement) => board.getAttribute('data-fen');
const evaluationBar = () => screen.getByRole('meter', { name: 'Evaluation' });
const rightRailOrder = () =>
  screen
    .getAllByRole('heading', {
      name: /^(Load a game|Engine lines|Game Review|Game & variations)$/,
    })
    .map((heading) => heading.textContent);

const boardStage = () => screen.getByRole('region', { name: 'Interactive chess board' });
const boardBadge = () => boardStage().querySelector('[data-classification][data-square]');
const clickButton = (name: string | RegExp) =>
  fireEvent.click(screen.getByRole('button', { name }));
const loadPosition = async (text: string) => {
  fireEvent.change(screen.getByLabelText('Paste a PGN game or a FEN position'), {
    target: { value: text },
  });
  await act(async () => clickButton('Load'));
};

function playBoardMove(from: Key, to: Key) {
  const ground = vi.mocked(Chessground).mock.results.at(-1)?.value;
  const after = ground?.state.movable.events.after;
  if (!ground || !after) throw new Error('Expected a mounted Chessground with a move handler');
  act(() => {
    ground.move(from, to);
    after(from, to, { premove: false });
  });
}

function expectBoardBadge(classification: string, square: string) {
  const badge = boardBadge();
  expect
    .soft([badge?.getAttribute('data-classification'), badge?.getAttribute('data-square')])
    .toEqual([classification, square]);
}

const QUEEN_SACRIFICE_FEN = '6k1/6pp/8/8/8/8/3Q2PP/6K1 w - - 0 1';
const AFTER_QH6 = '6k1/6pp/7Q/8/8/8/6PP/6K1 b - - 1 1';

describe('Analysis workspace', () => {
  beforeEach(() => {
    setStorageRepository(createMemoryStorage());
    resetAppStoreForTests();
  });

  it('shows the Evaluation Bar and top 3 MultiPV lines in SAN for the board position', async () => {
    const engine = new FakeEngineAdapter({
      positions: {
        [STARTING_FEN]: [
          fakeLine(1, { cp: 34 }, ['e2e4', 'e7e5', 'g1f3']),
          fakeLine(2, { cp: 28 }, ['d2d4', 'g8f6']),
          fakeLine(3, { cp: 20 }, ['c2c4']),
          fakeLine(4, { cp: 5 }, ['a2a3']),
        ],
      },
    });
    renderWorkspace(engine);

    const lines = await screen.findByRole('list', { name: 'Top 3 engine lines' });
    const rows = within(lines).getAllByRole('listitem');
    expect(rows.map((row) => row.textContent)).toEqual([
      '+0.341. e4 e5 2. Nf3',
      '+0.281. d4 Nf6',
      '+0.201. c4',
    ]);
    expect(screen.getByRole('meter', { name: 'Evaluation' })).toHaveAttribute(
      'aria-valuetext',
      '+0.34 — White is better by 0.34 pawns',
    );
    expect(engine.calls[0]?.options.multiPv).toBe(3);
  });

  it('steps through the game from Board controls and keeps Back to main line in the Move List', async () => {
    const user = userEvent.setup();
    renderWorkspace(new FakeEngineAdapter());
    await user.type(screen.getByLabelText('Paste a PGN game or a FEN position'), '1. e4 e5 *');
    await user.click(screen.getByRole('button', { name: 'Load' }));

    const toolbar = screen.getByRole('toolbar', { name: 'Board controls' });
    const navigation = within(toolbar).getByRole('group', { name: 'Move navigation' });
    const moves = screen.getByRole('region', { name: 'Game & variations' });
    expect(
      within(moves).queryAllByRole('button', {
        name: /^(Go to start|Previous move|Next move|Go to end)$/,
      }),
    ).toHaveLength(0);
    expect(within(moves).getByRole('button', { name: 'Back to main line' })).toBeInTheDocument();
    expect(within(navigation).getByRole('button', { name: 'Go to start' })).toBeDisabled();
    expect(within(navigation).getByRole('button', { name: 'Previous move' })).toBeDisabled();

    await user.click(within(navigation).getByRole('button', { name: 'Next move' }));
    expect(currentFen()).toBe(AFTER_E4);
    await user.click(within(navigation).getByRole('button', { name: 'Go to end' }));
    expect(currentFen()).toBe('rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2');
    await user.click(within(navigation).getByRole('button', { name: 'Previous move' }));
    expect(currentFen()).toBe(AFTER_E4);
    await user.click(within(navigation).getByRole('button', { name: 'Go to start' }));
    expect(currentFen()).toBe(STARTING_FEN);
  });

  it('moves Load a game below analysis after the first load and keeps it there when New board clears the evaluation', async () => {
    const user = userEvent.setup();
    const engine = new FakeEngineAdapter({
      manual: true,
      positions: { [AFTER_E4]: [fakeLine(1, { cp: -100 }, ['e7e5'])] },
    });
    renderWorkspace(engine);
    const analysisFirst = ['Engine lines', 'Game Review', 'Game & variations', 'Load a game'];

    expect
      .soft(rightRailOrder())
      .toEqual(['Load a game', 'Engine lines', 'Game Review', 'Game & variations']);
    await user.type(screen.getByLabelText('Paste a PGN game or a FEN position'), AFTER_E4);
    await user.click(screen.getByRole('button', { name: 'Load' }));
    expect.soft(rightRailOrder()).toEqual(analysisFirst);
    await act(async () => engine.finish());
    expect(evaluationBar()).toHaveAttribute(
      'aria-valuetext',
      '-1.00 — Black is better by 1.00 pawns',
    );

    await user.click(screen.getByRole('button', { name: 'New board' }));
    expect(rightRailOrder()).toEqual(analysisFirst);
    expect(evaluationBar()).toHaveAttribute('aria-valuenow', '50');
  });

  it('cancels the running Game Review when loading a zero-move FEN and discards its results', async () => {
    const user = userEvent.setup();
    const storage = createMemoryStorage();
    setStorageRepository(storage);
    const reviewEngines: FakeEngineAdapter[] = [];
    render(
      <AnalysisWorkspace
        engineFactory={() => new FakeEngineAdapter()}
        reviewEngineFactory={() => {
          const engine = new FakeEngineAdapter({ manual: true });
          reviewEngines.push(engine);
          return engine;
        }}
      />,
    );

    const input = screen.getByLabelText('Paste a PGN game or a FEN position');
    await user.type(input, '1. d4 *');
    await user.click(screen.getByRole('button', { name: 'Load' }));
    expect(screen.getByLabelText('Game Review progress')).toBeInTheDocument();
    expect(reviewEngines.some((engine) => engine.isSearching)).toBe(true);

    await user.clear(input);
    await user.paste(AFTER_E4);
    await user.click(screen.getByRole('button', { name: 'Load' }));

    expect(reviewEngines.every((engine) => engine.disposed)).toBe(true);
    await act(async () => reviewEngines.forEach((engine) => engine.finish()));

    expect(screen.getByRole('region', { name: 'Interactive chess board' })).toHaveAttribute(
      'data-fen',
      AFTER_E4,
    );
    expect(screen.queryByLabelText('Game Review progress')).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Game Review summary' })).not.toBeInTheDocument();
    expect(await storage.listGameReviews()).toEqual([]);
  });

  it.each([
    { depth: 21, complete: false, arrows: '' },
    { depth: 22, complete: false, arrows: 'e2e4' },
    { depth: 21, complete: true, arrows: 'e2e4' },
  ])(
    'shows "$arrows" for the best-move arrow at depth $depth (complete: $complete)',
    async ({ depth, complete, arrows }) => {
      vi.useFakeTimers();
      try {
        const engine = new FakeEngineAdapter({
          manual: true,
          fallback: [fakeLine(1, { cp: 34 }, ['e2e4'], depth)],
        });
        const { container } = renderWorkspace(engine);
        await act(async () => {
          if (complete) engine.finish();
          else await vi.advanceTimersByTimeAsync(100);
        });

        expect(
          screen.getByText(complete ? `Depth ${depth} · complete` : `Depth ${depth}`),
        ).toBeInTheDocument();
        expect(container.querySelector('.chess-board-stage')).toHaveAttribute(
          'data-arrows',
          arrows,
        );
      } finally {
        vi.useRealTimers();
      }
    },
  );

  it('keeps placeholder rows and the held evaluation while thinking, then clears both when the engine is turned off', async () => {
    const user = userEvent.setup();
    const engine = new FakeEngineAdapter({
      manual: true,
      positions: {
        [STARTING_FEN]: [
          fakeLine(1, { cp: 34 }, ['e2e4']),
          fakeLine(2, { cp: 28 }, ['d2d4']),
          fakeLine(3, { cp: 20 }, ['c2c4']),
        ],
      },
    });
    renderWorkspace(engine);
    await act(async () => engine.finish());

    await user.click(screen.getByRole('button', { name: /^Line 1:/ }));
    expect(currentFen()).toBe(AFTER_E4);
    expect(engine.isSearching).toBe(true);
    const lines = screen.getByRole('list', { name: 'Top 3 engine lines', busy: true });
    expect(within(lines).getAllByRole('listitem')).toHaveLength(3);
    expect(evaluationBar()).toHaveAttribute(
      'aria-valuetext',
      '+0.34 — White is better by 0.34 pawns',
    );

    const toggle = screen.getByRole('button', { name: 'Engine' });
    await user.click(toggle);
    expect(screen.queryByRole('list', { name: 'Top 3 engine lines' })).not.toBeInTheDocument();
    expect(screen.getByText('Engine is off. Turn it on to see live lines.')).toBeInTheDocument();
    expect(evaluationBar()).toHaveAttribute('aria-valuenow', '50');

    await user.click(toggle);
    expect(
      screen.getByRole('list', { name: 'Top 3 engine lines', busy: true }),
    ).toBeInTheDocument();
    expect(evaluationBar()).toHaveAttribute('aria-valuenow', '50');
  });

  it('rejects a malformed PGN with a clear error and keeps the current game', async () => {
    const user = userEvent.setup();
    const storage = createMemoryStorage();
    setStorageRepository(storage);
    const reviewEngineFactory = vi.fn(() => new FakeEngineAdapter());
    render(
      <AnalysisWorkspace
        engineFactory={() => new FakeEngineAdapter()}
        reviewEngineFactory={reviewEngineFactory}
      />,
    );

    const input = screen.getByLabelText('Paste a PGN game or a FEN position');
    await user.type(input, '1. e4 e5 2. Qxf7');
    await user.click(screen.getByRole('button', { name: 'Load' }));

    expect(screen.getByRole('alert')).toHaveTextContent('"Qxf7" is not a legal move at 2.');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(currentFen()).toBe(STARTING_FEN);
    expect(screen.queryByRole('button', { name: '1. e4' })).not.toBeInTheDocument();
    expect(rightRailOrder()[0]).toBe('Load a game');
    expect(reviewEngineFactory).not.toHaveBeenCalled();
    expect(screen.queryByLabelText('Game Review progress')).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Game Review summary' })).not.toBeInTheDocument();
    expect(await storage.listGameReviews()).toEqual([]);
  });

  it('opens a Bot handoff at its position, consumes it, and starts Game Review', async () => {
    useAppStore.getState().setHandoff({
      // Other tools write the en-passant square even when no capture is possible.
      fen: AFTER_E4.replace(' - ', ' e3 '),
      pgn: '1. e4 e5 2. Nf3 *',
      orientation: 'black',
      sourceWorkspace: 'bots',
    });

    renderWorkspace(new FakeEngineAdapter());

    expect(currentFen()).toBe(AFTER_E4);
    expect(screen.getByRole('button', { name: '2. Nf3' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Interactive chess board' })).toHaveAttribute(
      'data-orientation',
      'black',
    );
    expect(useAppStore.getState().handoff).toBeNull();
    expect(await screen.findByRole('region', { name: 'Game Review summary' })).toBeInTheDocument();
  });

  it('starts Game Review on Load, labels the move list, and jumps the board from the evaluation graph', async () => {
    const user = userEvent.setup();
    renderWorkspace(new FakeEngineAdapter());
    const input = screen.getByLabelText('Paste a PGN game or a FEN position');
    const pgn = '1. e4 e5 2. h4 *';
    const expectUnsubmitted = () => {
      expect(screen.queryByRole('button', { name: '1. e4' })).not.toBeInTheDocument();
      expect(screen.queryByLabelText('Game Review progress')).not.toBeInTheDocument();
      expect(screen.queryByRole('region', { name: 'Game Review summary' })).not.toBeInTheDocument();
    };

    await user.type(input, pgn);
    expectUnsubmitted();
    await user.clear(input);
    await user.paste(pgn);
    expect(input).toHaveValue(pgn);
    expectUnsubmitted();
    await user.click(screen.getByRole('button', { name: 'Load' }));

    const summary = await screen.findByRole('region', { name: 'Game Review summary' });
    expect(within(summary).getByLabelText('White accuracy')).toHaveTextContent('100.0%');
    const moveList = screen.getByLabelText('Move list');
    expect(
      within(moveList)
        .getAllByRole('img')
        .map((badge) => badge.getAttribute('aria-label')),
    ).toEqual(['Book', 'Book', 'Best']);

    await user.click(screen.getByRole('button', { name: /^Jump to 1\. e4 / }));
    expect(currentFen()).toBe(AFTER_E4);
    expect(within(summary).getByRole('status')).toHaveTextContent('1. e4 · Book');

    await user.click(screen.getByText(/Saved Reviews/));
    expect(
      within(screen.getByRole('list', { name: 'Saved Reviews' })).getAllByRole('listitem'),
    ).toHaveLength(1);
  });

  it('queues a newly classified Inaccuracy and accepts a strong alternative in Retry Drill', async () => {
    const chess = new Chess();
    chess.move('e4');
    chess.move('e5');
    const before = chess.fen();
    chess.move('h4');
    const played = chess.fen();
    chess.undo();
    chess.move('Nc3');
    const alternative = chess.fen();
    render(
      <AnalysisWorkspace
        engineFactory={() => new FakeEngineAdapter()}
        reviewEngineFactory={() =>
          new FakeEngineAdapter({
            positions: {
              [before]: [fakeLine(1, { cp: 0 }, ['g1f3'])],
              [played]: [fakeLine(1, { cp: -70 }, ['g8f6'])],
              [alternative]: [fakeLine(1, { cp: -35 }, ['g8f6'])],
            },
            fallback: [fakeLine(1, { cp: 0 }, ['a2a3'])],
          })
        }
      />,
    );

    await loadPosition('1. e4 e5 2. h4 *');
    const summary = await screen.findByRole('region', { name: 'Game Review summary' });
    const accuracy = within(summary).getByLabelText('White accuracy');
    expect(accuracy).toHaveTextContent(/^\d+\.\d%$/);
    const whiteAccuracy = Number.parseFloat(accuracy.textContent ?? '');
    expect.soft(whiteAccuracy).toBeGreaterThan(65);
    expect.soft(whiteAccuracy).toBeLessThanOrEqual(85);
    expect
      .soft(within(screen.getByLabelText('Move list')).queryByRole('img', { name: 'Inaccuracy' }))
      .toBeInTheDocument();

    clickButton('Start Retry Drill');
    expect(screen.getByText(/You played/)).toHaveTextContent('You played 2. h4 (Inaccuracy)');
    expect
      .soft(within(screen.getByRole('region', { name: 'Retry Drill' })).getByText(/1 of 1/))
      .not.toHaveTextContent(/\bmistake\b/i);
    await act(async () => playBoardMove('b1', 'c3'));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Show Best' })).toBeDisabled();
    });
  });

  it('starts Game Review for a PGN with exactly one move', async () => {
    const user = userEvent.setup();
    renderWorkspace(new FakeEngineAdapter());

    await user.type(screen.getByLabelText('Paste a PGN game or a FEN position'), '1. e4 *');
    await user.click(screen.getByRole('button', { name: 'Load' }));

    expect(await screen.findByRole('region', { name: 'Game Review summary' })).toBeInTheDocument();
  });

  it('reopens a saved Game Review from the Training Hub and shows its active move evaluation without live lines', async () => {
    const user = userEvent.setup();
    const storage = createMemoryStorage({
      gameReviews: [
        {
          id: 'saved-1',
          title: 'Ann vs Ben',
          pgn: '1. e4 e5 *',
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
          whiteAccuracy: 100,
          blackAccuracy: 12.5,
          moves: [
            {
              ply: 1,
              san: 'e4',
              uci: 'e2e4',
              fen: AFTER_E4,
              classification: 'Book',
              evalCp: 30,
              mateIn: null,
            },
            {
              ply: 2,
              san: 'e5',
              uci: 'e7e5',
              fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2',
              classification: 'Blunder',
              evalCp: 400,
              mateIn: null,
            },
          ],
          retryCompletedPlies: [],
        },
      ],
    });
    setStorageRepository(storage);
    useAppStore
      .getState()
      .setHandoff({ fen: STARTING_FEN, sourceWorkspace: 'training-hub', reviewId: 'saved-1' });

    const engine = new FakeEngineAdapter({
      manual: true,
      positions: { [AFTER_E4]: [fakeLine(1, { cp: -100 }, ['e7e5'])] },
    });
    renderWorkspace(engine);

    const summary = await screen.findByRole('region', { name: 'Game Review summary' });
    expect(within(summary).getByLabelText('Black accuracy')).toHaveTextContent('12.5%');
    expect(await storage.getGameReview('saved-1')).toMatchObject({ blackAccuracy: 12.5 });
    expect(
      within(screen.getByLabelText('Move list')).getByRole('img', { name: 'Blunder' }),
    ).toBeInTheDocument();
    expect(useAppStore.getState().handoff).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Next move' }));
    await act(async () => engine.finish());
    expect(evaluationBar()).toHaveAttribute(
      'aria-valuetext',
      '-1.00 — Black is better by 1.00 pawns',
    );

    await user.click(screen.getByRole('button', { name: 'Engine' }));
    expect(evaluationBar()).toHaveAttribute(
      'aria-valuetext',
      '+0.30 — White is better by 0.30 pawns',
    );
    await user.click(screen.getByRole('button', { name: 'Next move' }));
    expect(evaluationBar()).toHaveAttribute(
      'aria-valuetext',
      '+4.00 — White is better by 4.00 pawns',
    );

    await user.click(screen.getByRole('button', { name: 'Run Game Review' }));
    await waitFor(() => {
      const rerun = screen.getByRole('region', { name: 'Game Review summary' });
      expect(within(rerun).getByLabelText('Black accuracy')).toHaveTextContent('100.0%');
    });
  });

  describe('Retry Drill', () => {
    // 1. e4 f6? 2. d4 g5?? — both mistakes are Black's.
    const drillReview: GameReviewRecord = {
      id: 'drill-1',
      title: 'Ann vs Ben',
      pgn: '[White "Ann"]\n[Black "Ben"]\n\n1. e4 f6 2. d4 g5 *',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
      whitePlayer: 'Ann',
      blackPlayer: 'Ben',
      moves: [
        {
          ply: 1,
          san: 'e4',
          uci: 'e2e4',
          fen: AFTER_E4,
          classification: 'Book',
          evalCp: 30,
          mateIn: null,
        },
        {
          ply: 2,
          san: 'f6',
          uci: 'f7f6',
          fen: 'rnbqkbnr/ppppp1pp/5p2/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2',
          classification: 'Mistake',
          evalCp: 120,
          mateIn: null,
          bestMoveUci: 'e7e5',
          bestMoveSan: 'e5',
        },
        {
          ply: 3,
          san: 'd4',
          uci: 'd2d4',
          fen: 'rnbqkbnr/ppppp1pp/5p2/8/3PP3/8/PPP2PPP/RNBQKBNR b KQkq - 0 2',
          classification: 'Best',
          evalCp: 120,
          mateIn: null,
        },
        {
          ply: 4,
          san: 'g5',
          uci: 'g7g5',
          fen: 'rnbqkbnr/ppppp2p/5p2/6p1/3PP3/8/PPP2PPP/RNBQKBNR w KQkq - 0 3',
          classification: 'Blunder',
          evalCp: null,
          mateIn: 1,
          bestMoveUci: 'e7e6',
          bestMoveSan: 'e6',
        },
      ],
      retryCompletedPlies: [],
    };

    beforeEach(() => {
      setStorageRepository(createMemoryStorage({ gameReviews: [drillReview] }));
    });

    it('launches a Retry Drill from the Game Review on the side with mistakes and ends with a summary', async () => {
      const user = userEvent.setup();
      useAppStore
        .getState()
        .setHandoff({ fen: STARTING_FEN, sourceWorkspace: 'training-hub', reviewId: 'drill-1' });
      renderWorkspace(new FakeEngineAdapter());

      await screen.findByRole('region', { name: 'Game Review summary' });
      expect(screen.getByRole('button', { name: 'Black' })).toHaveAttribute('aria-pressed', 'true');
      expect(screen.queryByRole('button', { name: 'White' })).not.toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Start Retry Drill' }));

      expect.soft(screen.queryByRole('group', { name: 'Move navigation' })).not.toBeInTheDocument();
      expect.soft(screen.queryByRole('region', { name: 'Engine lines' })).not.toBeInTheDocument();

      const board = screen.getByRole('region', { name: 'Interactive chess board' });
      expect(board).toHaveAttribute('data-orientation', 'black');
      expect(currentFenOnBoard(board)).toBe(AFTER_E4);
      expect(screen.getByText(/You played/)).toHaveTextContent('You played 1... f6 (Mistake)');

      await user.click(screen.getByRole('button', { name: 'Show Best' }));
      const drill = screen.getByRole('region', { name: 'Retry Drill' });
      expect(within(drill).getByRole('status')).toHaveTextContent('The best move was e5.');
      await user.click(screen.getByRole('button', { name: /^Next\b/ }));
      expect(screen.getByText(/You played/)).toHaveTextContent('You played 2... g5 (Blunder)');

      await user.click(screen.getByRole('button', { name: 'Finish Drill' }));
      const summary = screen.getByRole('region', { name: 'Retry Drill summary' });
      expect(summary).toHaveTextContent(/0 of 2/);

      await user.click(screen.getByRole('button', { name: 'Exit Drill' }));
      expect(screen.getByRole('region', { name: 'Game Review summary' })).toBeInTheDocument();
    });

    it('shows the reviewed destination badge through Flip and hides it at root and in Retry Drill', async () => {
      useAppStore.getState().setHandoff({
        fen: STARTING_FEN,
        sourceWorkspace: 'training-hub',
        reviewId: drillReview.id,
      });
      await act(async () => renderWorkspace(new FakeEngineAdapter({ manual: true })));

      expect(boardBadge()).toBeNull();
      clickButton('Next move');
      expectBoardBadge('Book', 'e4');
      expect.soft(boardBadge()).toHaveStyle({ gridRow: '5', gridColumn: '5' });
      clickButton('Flip board');
      expect(boardStage()).toHaveAttribute('data-orientation', 'black');
      expectBoardBadge('Book', 'e4');
      expect.soft(boardBadge()).toHaveStyle({ gridRow: '4', gridColumn: '4' });

      clickButton('Go to start');
      expect(boardBadge()).toBeNull();
      clickButton('Next move');
      clickButton('Start Retry Drill');
      expect(boardStage()).toHaveAttribute('data-fen', AFTER_E4);
      expect(boardBadge()).toBeNull();
    });

    it('resumes a partially solved Retry Drill on the first unsolved position from Training Hub', async () => {
      setStorageRepository(
        createMemoryStorage({ gameReviews: [{ ...drillReview, retryCompletedPlies: [2] }] }),
      );
      useAppStore.getState().setHandoff({
        fen: STARTING_FEN,
        sourceWorkspace: 'training-hub',
        reviewId: drillReview.id,
        startRetryDrill: 'black',
      });
      renderWorkspace(new FakeEngineAdapter());

      const drill = await screen.findByRole('region', { name: 'Retry Drill' });
      expect.soft(drill).toHaveTextContent(/1 of 1/);
      expect
        .soft(boardStage())
        .toHaveAttribute(
          'data-fen',
          'rnbqkbnr/ppppp1pp/5p2/8/3PP3/8/PPP2PPP/RNBQKBNR b KQkq - 0 2',
        );
      await waitFor(() => expect(boardStage()).toHaveAttribute('data-orientation', 'black'));
    });

    it('persists an accepted solve and lowers Training Hub remaining progress on Exit Drill', async () => {
      const storage = createMemoryStorage({ gameReviews: [drillReview] });
      setStorageRepository(storage);
      useAppStore.getState().setHandoff({
        fen: STARTING_FEN,
        sourceWorkspace: 'training-hub',
        reviewId: drillReview.id,
        startRetryDrill: 'black',
      });
      renderWorkspace(new FakeEngineAdapter());

      const drill = await screen.findByRole('region', { name: 'Retry Drill' });
      await act(async () => playBoardMove('e7', 'e5'));
      expect(within(drill).getByRole('status')).toHaveTextContent("e5 is the engine's best move!");

      await act(async () => clickButton('Exit Drill'));
      expect.soft((await storage.getGameReview(drillReview.id))?.retryCompletedPlies).toEqual([2]);
      const { recentReviews } = await loadTrainingHubProgress(storage);
      expect(recentReviews[0]?.retryRemaining).toBe(1);
    });

    it('keeps a Retry Drill solve saved by another tab when saving its own', async () => {
      const storage = createMemoryStorage({ gameReviews: [drillReview] });
      setStorageRepository(storage);
      useAppStore.getState().setHandoff({
        fen: STARTING_FEN,
        sourceWorkspace: 'training-hub',
        reviewId: drillReview.id,
        startRetryDrill: 'black',
      });
      renderWorkspace(new FakeEngineAdapter());
      await screen.findByRole('region', { name: 'Retry Drill' });

      await storage.saveGameReview({ ...drillReview, retryCompletedPlies: [4] });
      await act(async () => playBoardMove('e7', 'e5'));

      expect((await storage.getGameReview(drillReview.id))?.retryCompletedPlies).toEqual([2, 4]);
    });

    it('keeps a fresh FEN when an older Training Hub Game Review read resolves', async () => {
      const storage = createMemoryStorage({ gameReviews: [drillReview] });
      const saved = await storage.getGameReview(drillReview.id);
      let release!: (review: GameReviewRecord | null) => void;
      const pendingRead = new Promise<GameReviewRecord | null>((resolve) => {
        release = resolve;
      });
      const read = vi.spyOn(storage, 'getGameReview').mockReturnValueOnce(pendingRead);
      setStorageRepository(storage);
      useAppStore.getState().setHandoff({
        fen: STARTING_FEN,
        sourceWorkspace: 'training-hub',
        reviewId: drillReview.id,
      });
      renderWorkspace(new FakeEngineAdapter());

      expect(read).toHaveBeenCalledWith(drillReview.id);
      await loadPosition(QUEEN_SACRIFICE_FEN);
      expect(boardStage()).toHaveAttribute('data-fen', QUEEN_SACRIFICE_FEN);
      await act(async () => release(saved));

      expect(boardStage()).toHaveAttribute('data-fen', QUEEN_SACRIFICE_FEN);
    });
  });

  it('switches Analysis source tabs with ArrowRight while keeping the board position', async () => {
    const user = userEvent.setup();
    renderWorkspace(new FakeEngineAdapter());
    await loadPosition('1. e4 *');
    expect(currentFen()).toBe(STARTING_FEN);
    const tabs = within(screen.getByRole('tablist', { name: 'Game source' }));
    const paste = tabs.getByRole('tab', { name: 'Paste PGN / FEN' });
    const importGames = tabs.getByRole('tab', { name: 'Import from Chess.com / Lichess' });
    paste.focus();

    await user.keyboard('{ArrowRight}');

    expect.soft(importGames).toHaveFocus();
    expect.soft(importGames).toHaveAttribute('aria-selected', 'true');
    expect(currentFen()).toBe(STARTING_FEN);
  });

  describe('Import from Chess.com / Lichess', () => {
    it('starts Game Review and moves Load a game below analysis while keeping the fetched list', async () => {
      const user = userEvent.setup();
      const adapter: GameImportAdapter = {
        fetchRecentGames: async () => {
          return [
            {
              id: 'lichess:g1',
              platform: 'lichess',
              white: { username: 'ann', rating: 1500 },
              black: { username: 'ben', rating: 1480 },
              result: '0-1',
              timeControl: '5+3',
              playedAt: '2026-11-01T12:00:00.000Z',
              pgn: '[White "ann"]\n[Black "ben"]\n\n1. e4 e5 2. Nf3 Nc6 0-1',
              url: 'https://lichess.org/g1',
            },
          ];
        },
      };
      renderWorkspace(new FakeEngineAdapter(), adapter);

      await user.click(screen.getByRole('tab', { name: /Import from Chess.com/ }));
      await user.click(screen.getByRole('button', { name: 'Lichess' }));
      await user.type(screen.getByLabelText('Lichess username'), 'ben');
      await user.click(screen.getByRole('button', { name: 'Fetch games' }));

      const list = await screen.findByRole('list', { name: 'Imported games' });
      const game = within(list).getByRole('button', { name: /ann \(1500\) vs ben/ });
      expect(rightRailOrder()[0]).toBe('Load a game');
      await user.click(game);

      expect(rightRailOrder().at(-1)).toBe('Load a game');
      expect(screen.getByRole('list', { name: 'Imported games' })).toContainElement(game);
      expect(screen.getByRole('button', { name: '2. Nf3' })).toBeInTheDocument();
      expect(within(screen.getByRole('tabpanel')).getByRole('status')).toHaveTextContent(
        'Imported from Lichess: ann vs ben',
      );
      expect(
        await screen.findByRole('region', { name: 'Game Review summary' }),
      ).toBeInTheDocument();
    });

    it('shows the import error with the PGN-paste fallback', async () => {
      const user = userEvent.setup();
      const adapter: GameImportAdapter = {
        fetchRecentGames: async () => {
          throw new ImportError(
            'not-found',
            'No Chess.com player named “ghost” was found. Paste PGN instead.',
          );
        },
      };
      renderWorkspace(new FakeEngineAdapter(), adapter);

      await user.click(screen.getByRole('tab', { name: /Import from Chess.com/ }));
      await user.type(screen.getByLabelText('Chess.com username'), 'ghost');
      await user.click(screen.getByRole('button', { name: 'Fetch games' }));

      expect(await screen.findByRole('alert')).toHaveTextContent('No Chess.com player named');
      expect(screen.queryByRole('list', { name: 'Imported games' })).not.toBeInTheDocument();
    });
  });

  describe('Live Move Classification', () => {
    it('shows Book on a manual opening move while the live search is pending', async () => {
      const engine = new FakeEngineAdapter({ manual: true });
      renderWorkspace(engine);

      await act(async () => playBoardMove('e2', 'e4'));

      expect(boardStage()).toHaveAttribute('data-fen', AFTER_E4);
      expect(engine.isSearching).toBe(true);
      expectBoardBadge('Book', 'e4');
    });

    it.each(['New board', 'load another game'] as const)(
      'confirms a variation at depth 16, retains its badges on revisit, and clears them on %s',
      async (reset) => {
        vi.useFakeTimers();
        try {
          const engine = new FakeEngineAdapter({ manual: true });
          renderWorkspace(engine);
          await loadPosition('1. e4 e5 *');
          clickButton('Next move');
          expect(boardStage()).toHaveAttribute('data-fen', AFTER_E4);
          // The Game Review supplies the evaluated e4 position. ...a6 leaves that eval intact.
          playBoardMove('a7', 'a6');
          const variation = within(screen.getByRole('group', { name: 'Side variation' }));
          const childSearch = engine.calls.at(-1);
          expect(childSearch?.fen).toBe(currentFen());
          const reportDepth = async (depth: number) => {
            await act(async () => {
              childSearch?.options.onUpdate?.([fakeLine(1, { cp: 20 }, ['g1f3'], depth)]);
              await vi.advanceTimersByTimeAsync(100);
            });
            expect(screen.getByText(`Depth ${depth}`)).toBeInTheDocument();
          };

          await reportDepth(15);
          expect(boardBadge()).toBeNull();
          expect(variation.queryByRole('img')).not.toBeInTheDocument();
          await reportDepth(16);
          expectBoardBadge('Best', 'a6');
          expect.soft(variation.queryByRole('img', { name: 'Best' })).toBeInTheDocument();

          clickButton('Previous move');
          clickButton('1... a6');
          expectBoardBadge('Best', 'a6');
          expect.soft(variation.queryByRole('img', { name: 'Best' })).toBeInTheDocument();

          if (reset === 'New board') {
            clickButton('New board');
            playBoardMove('e2', 'e4');
          } else {
            await loadPosition('1. e4 c5 *');
            clickButton('Next move');
          }
          playBoardMove('a7', 'a6');
          expect(boardBadge()).toBeNull();
          expect(
            within(screen.getByLabelText('Move list')).queryByRole('img', { name: 'Best' }),
          ).not.toBeInTheDocument();
        } finally {
          vi.useRealTimers();
        }
      },
    );

    it.each([
      { before: 0, after: -40, expected: 'Good' },
      { before: 0, after: -70, expected: 'Inaccuracy' },
      { before: 1400, after: 900, expected: 'Good' },
    ])(
      'badges a live move from $before to $after cp as $expected',
      async ({ before, after, expected }) => {
        const chess = new Chess();
        chess.move('h4');
        const engine = new FakeEngineAdapter({
          manual: true,
          positions: {
            [STARTING_FEN]: [fakeLine(1, { cp: before }, ['e2e4'])],
            [chess.fen()]: [fakeLine(1, { cp: after }, ['e7e5'])],
          },
        });
        renderWorkspace(engine);
        await act(async () => engine.finish());
        playBoardMove('h2', 'h4');
        await act(async () => engine.finish());
        expectBoardBadge(expected, 'h4');
      },
    );

    it('confirms a move with a forced reply when live search finishes below depth 16', async () => {
      // After Qh6+, gxh6 is Black's only legal reply.
      const before = '7k/5Kp1/8/8/8/8/3Q4/8 w - - 0 1';
      const after = '7k/5Kp1/7Q/8/8/8/8/8 b - - 1 1';
      const engine = new FakeEngineAdapter({
        manual: true,
        positions: {
          [before]: [fakeLine(1, { cp: -500 }, ['d2h6'])],
          [after]: [fakeLine(1, { cp: -500 }, ['g7h6'], 5)],
        },
      });
      renderWorkspace(engine);
      await loadPosition(before);
      await act(async () => engine.finish());

      playBoardMove('d2', 'h6');
      expect(boardStage()).toHaveAttribute('data-fen', after);
      expect(boardBadge()).toBeNull();
      await act(async () => engine.finish());

      expect(screen.getByText('Depth 5 · complete')).toBeInTheDocument();
      expectBoardBadge('Best', 'h6');
    });

    it.each(['engine off', 'parent search pending'] as const)(
      'leaves a non-book move unbadged with %s',
      async (condition) => {
        const engine = new FakeEngineAdapter({
          manual: true,
          positions: { [STARTING_FEN]: [fakeLine(1, { cp: 0 }, ['a2a3'])] },
          fallback: [fakeLine(1, { cp: 0 }, ['a7a6'])],
        });
        renderWorkspace(engine);
        if (condition === 'engine off') {
          await act(async () => engine.finish());
          clickButton('Engine');
        }
        const searchesBeforeMove = engine.calls.length;
        playBoardMove('a2', 'a3');
        await act(async () => engine.finish());

        expect(boardStage()).toHaveAttribute('data-fen', expect.stringContaining('P7/1PPPPPPP'));
        expect(boardBadge()).toBeNull();
        expect(
          within(screen.getByLabelText('Move list')).queryByRole('img'),
        ).not.toBeInTheDocument();
        expect(engine.calls).toHaveLength(
          searchesBeforeMove + (condition === 'engine off' ? 0 : 1),
        );

        // The same move is classifiable once both prerequisites are present.
        clickButton('New board');
        if (condition === 'engine off') clickButton('Engine');
        await act(async () => engine.finish());
        playBoardMove('a2', 'a3');
        await act(async () => engine.finish());
        expectBoardBadge('Best', 'a3');
      },
    );
  });

  describe('Brilliant sound', () => {
    it('layers the cue on forward steps and direct jumps, and skips it on backward steps or mute', async () => {
      const playSound = vi.spyOn(sound, 'playChessSound').mockImplementation(() => {});
      try {
        const engine = new FakeEngineAdapter({
          manual: true,
          positions: {
            [QUEEN_SACRIFICE_FEN]: [fakeLine(1, { cp: 400 }, ['d2h6'])],
          },
        });
        const pgn = `[SetUp "1"]\n[FEN "${QUEEN_SACRIFICE_FEN}"]\n\n1. Qh6 gxh6 *`;
        render(
          <AnalysisWorkspace
            engineFactory={() => engine}
            reviewEngineFactory={() =>
              new FakeEngineAdapter({
                positions: {
                  [QUEEN_SACRIFICE_FEN]: [fakeLine(1, { cp: 400 }, ['d2h6'])],
                  [AFTER_QH6]: [fakeLine(1, { cp: -400 }, ['g7h6'])],
                },
                fallback: [fakeLine(1, { cp: 400 }, ['g2g3'])],
              })
            }
          />,
        );
        await loadPosition(pgn);
        expect(
          within(screen.getByLabelText('Move list')).getByRole('img', { name: 'Brilliant' }),
        ).toBeInTheDocument();
        const brilliantCalls = () =>
          playSound.mock.calls.filter(([kind]) => String(kind) === 'brilliant');
        expect(brilliantCalls()).toEqual([]);

        for (const target of ['Next move', '1. Qh6', /^Jump to 1\. Qh6 /]) {
          clickButton('Go to start');
          playSound.mockClear();
          clickButton(target);
          expect(boardStage()).toHaveAttribute('data-fen', AFTER_QH6);
          expect.soft(playSound).toHaveBeenCalledWith('move', true);
          expect.soft(brilliantCalls()).toEqual([['brilliant', true]]);
        }

        playSound.mockClear();
        clickButton('Next move'); // gxh6 is not Brilliant.
        clickButton('Previous move'); // Qh6, reached by going backward.
        clickButton('Go to start');
        expect(brilliantCalls()).toEqual([]);

        await act(async () => engine.finish());
        playSound.mockClear();
        clickButton(/^Line 1: .*Qh6/);
        expect(boardStage()).toHaveAttribute('data-fen', AFTER_QH6);
        expect(playSound).toHaveBeenCalledWith('move', true);
        clickButton('Go to start');
        playSound.mockClear();

        await act(async () => clickButton(/sound/i));
        clickButton('Next move');
        expect(boardStage()).toHaveAttribute('data-fen', AFTER_QH6);
        expect(brilliantCalls()).toEqual([]);
      } finally {
        playSound.mockRestore();
      }
    });

    it('plays the live Brilliant cue once at confirmation and stays quiet on backward revisit', async () => {
      vi.useFakeTimers();
      const playSound = vi.spyOn(sound, 'playChessSound').mockImplementation(() => {});
      try {
        const engine = new FakeEngineAdapter({
          manual: true,
          positions: {
            [QUEEN_SACRIFICE_FEN]: [fakeLine(1, { cp: 400 }, ['d2h6'])],
            [AFTER_QH6]: [fakeLine(1, { cp: -400 }, ['g7h6'], 16)],
          },
        });
        renderWorkspace(engine);
        await loadPosition(QUEEN_SACRIFICE_FEN);
        await act(async () => engine.finish());

        playBoardMove('d2', 'h6');
        expect(playSound.mock.calls).toEqual([['move', true]]);
        await act(async () => vi.advanceTimersByTimeAsync(100));
        expect(screen.getByText('Depth 16')).toBeInTheDocument();
        expect.soft(playSound.mock.calls).toEqual([
          ['move', true],
          ['brilliant', true],
        ]);

        await act(async () => engine.finish());
        playBoardMove('g7', 'h6');
        clickButton('Previous move');
        expect(boardStage()).toHaveAttribute('data-fen', AFTER_QH6);
        expect
          .soft(playSound.mock.calls.filter(([kind]) => String(kind) === 'brilliant'))
          .toEqual([['brilliant', true]]);
      } finally {
        playSound.mockRestore();
        vi.useRealTimers();
      }
    });
    it('shows the live Brilliant badge without a cue when the evaluation first settles after rewinding', async () => {
      vi.useFakeTimers();
      const playSound = vi.spyOn(sound, 'playChessSound').mockImplementation(() => {});
      try {
        const engine = new FakeEngineAdapter({
          manual: true,
          positions: {
            [QUEEN_SACRIFICE_FEN]: [fakeLine(1, { cp: 400 }, ['d2h6'])],
            [AFTER_QH6]: [fakeLine(1, { cp: -400 }, ['g7h6'], 16)],
          },
        });
        renderWorkspace(engine);
        await loadPosition(QUEEN_SACRIFICE_FEN);
        await act(async () => engine.finish());

        playBoardMove('d2', 'h6');
        expect(boardBadge()).toBeNull();
        playBoardMove('g7', 'h6');
        clickButton('Previous move');
        await act(async () => vi.advanceTimersByTimeAsync(100));

        expectBoardBadge('Brilliant', 'h6');
        expect(playSound.mock.calls.filter(([kind]) => kind === 'brilliant')).toEqual([]);
      } finally {
        playSound.mockRestore();
        vi.useRealTimers();
      }
    });
  });
  describe('Player Bars', () => {
    const namedPgn = '[White "Alice"]\n[Black "Ben"]\n\n1. e4 *';
    const avatarUrls = {
      alice: 'https://images.chesscomfiles.com/uploads/v1/user/123/avatar.png',
      ben: 'https://images.chesscomfiles.com/uploads/v1/user/456/avatar.png',
    };

    const playerBars = () => Array.from(document.querySelectorAll<HTMLElement>('.player-bar'));
    const barText = () => playerBars().map((bar) => bar.textContent);
    const avatarSources = () =>
      playerBars().map((bar) => bar.querySelector('img')?.getAttribute('src'));

    function createImportAdapter(pgn = namedPgn) {
      const fetchPlayerAvatar = vi.fn(async (_platform: ImportPlatform, username: string) => {
        return avatarUrls[username.toLowerCase() as keyof typeof avatarUrls];
      });
      const adapter: GameImportAdapter & { fetchPlayerAvatar: typeof fetchPlayerAvatar } = {
        fetchPlayerAvatar,
        fetchRecentGames: async (platform) => [
          {
            id: `${platform}:g1`,
            platform,
            white: { username: 'Alice', rating: 2200 },
            black: { username: 'Ben', rating: 2100 },
            result: '*',
            timeControl: '5+3',
            playedAt: '2026-11-01T12:00:00.000Z',
            pgn,
            url:
              platform === 'chesscom'
                ? 'https://www.chess.com/game/live/1'
                : 'https://lichess.org/g1',
          },
        ],
      };
      return adapter;
    }

    function deferAvatars(adapter: ReturnType<typeof createImportAdapter>) {
      let release!: () => void;
      const pending = new Promise<void>((resolve) => {
        release = resolve;
      });
      const lookup = adapter.fetchPlayerAvatar.getMockImplementation();
      if (!lookup) throw new Error('Expected an avatar lookup');
      adapter.fetchPlayerAvatar.mockImplementation(async (...args) => {
        await pending;
        return lookup(...args);
      });
      return release;
    }

    const avatarRequests = (adapter: ReturnType<typeof createImportAdapter>) =>
      adapter.fetchPlayerAvatar.mock.calls
        .map(([platform, username]) => [platform, username.toLowerCase()])
        .sort();

    async function importAsBlack(platform: ImportPlatform) {
      fireEvent.click(screen.getByRole('tab', { name: /Import from Chess.com/ }));
      const site = platform === 'chesscom' ? 'Chess.com' : 'Lichess';
      clickButton(site);
      fireEvent.change(screen.getByLabelText(`${site} username`), { target: { value: 'bEN' } });
      await act(async () => clickButton('Fetch games'));
      await act(async () => clickButton(/Alice \(2200\) vs Ben/));
    }

    it('keeps both anonymous bars with king silhouettes on a blank board and a headerless FEN', async () => {
      renderWorkspace(new FakeEngineAdapter({ manual: true }));

      const expectAnonymousBars = () => {
        expect
          .soft(barText())
          .toEqual([expect.stringMatching(/Black/), expect.stringMatching(/White/)]);
        for (const bar of playerBars()) {
          expect
            .soft(
              bar.querySelector('svg, [aria-label*="king" i]') !== null ||
                /[♔♚]/.test(bar.textContent ?? ''),
            )
            .toBe(true);
          expect(within(bar).queryByText(/%/)).not.toBeInTheDocument();
        }
      };
      expectAnonymousBars();
      await loadPosition(AFTER_E4);
      expect(boardStage()).toHaveAttribute('data-fen', AFTER_E4);
      expectAnonymousBars();
    });

    it('assigns PGN titles and ratings to the correct bars and swaps the bars on Flip', async () => {
      renderWorkspace(new FakeEngineAdapter({ manual: true }));
      await loadPosition(
        '[WhiteTitle "GM"]\n[BlackTitle "IM"]\n[WhiteElo "2500"]\n[BlackElo "2400"]\n' + namedPgn,
      );
      const names = [
        expect.stringMatching(/IM\s*Ben\s*\(2400\)/),
        expect.stringMatching(/GM\s*Alice\s*\(2500\)/),
      ];
      expect.soft(barText()).toEqual(names);
      clickButton('Flip board');
      expect.soft(barText()).toEqual([...names].reverse());
    });

    it('groups all missing pieces and uses actual material after promotion', async () => {
      renderWorkspace(new FakeEngineAdapter({ manual: true }));
      // Black is missing two pawns and one of every other non-king piece.
      await loadPosition('1nb1k2r/1pppppp1/8/8/8/8/PPPPPPPP/RNBQKBNR w - - 0 1');
      const capturedGlyphs = () =>
        playerBars().map((bar) => (bar.textContent ?? '').match(/[♙♘♗♖♕♟♞♝♜♛]/gu)?.join('') ?? '');
      expect
        .soft(capturedGlyphs())
        .toEqual(['', expect.stringMatching(/^[♙♟]{2}[♘♞][♗♝][♖♜][♕♛]$/u)]);
      expect
        .soft(barText())
        .toEqual([expect.not.stringMatching(/\+\d/), expect.stringContaining('+22')]);

      // White replaced a pawn with a second queen. Black shows only the missing pawn.
      await loadPosition('rnbqkbnr/pppppppp/8/8/8/8/QPPPPPPP/RNBQKBNR w KQkq - 0 1');
      expect.soft(capturedGlyphs()).toEqual([expect.stringMatching(/^[♙♟]$/u), '']);
      expect
        .soft(barText())
        .toEqual([expect.not.stringMatching(/\+\d/), expect.stringContaining('+8')]);
    });

    it.each(['chesscom', 'lichess'] as const)(
      'orients %s imports to the searched player and only fetches Chess.com avatars',
      async (platform) => {
        const adapter = createImportAdapter();
        renderWorkspace(new FakeEngineAdapter({ manual: true }), adapter);
        await importAsBlack(platform);

        expect.soft(boardStage()).toHaveAttribute('data-orientation', 'black');
        expect
          .soft(barText())
          .toEqual([
            expect.stringMatching(/Alice\s*\(2200\)/),
            expect.stringMatching(/Ben\s*\(2100\)/),
          ]);
        if (platform === 'chesscom') {
          expect
            .soft(adapter.fetchPlayerAvatar.mock.calls)
            .toEqual(
              expect.arrayContaining([
                expect.arrayContaining(['chesscom', 'Alice']),
                expect.arrayContaining(['chesscom', 'Ben']),
              ]),
            );
          expect.soft(avatarSources()).toEqual([avatarUrls.alice, avatarUrls.ben]);
        } else {
          expect(adapter.fetchPlayerAvatar).not.toHaveBeenCalled();
          expect
            .soft(barText())
            .toEqual([expect.stringMatching(/^A\s*Alice/), expect.stringMatching(/^B\s*Ben/)]);
          expect(playerBars().flatMap((bar) => Array.from(bar.querySelectorAll('img')))).toEqual(
            [],
          );
        }

        clickButton('Flip board');
        expect.soft(boardStage()).toHaveAttribute('data-orientation', 'white');
        expect
          .soft(barText())
          .toEqual([expect.stringContaining('Ben'), expect.stringContaining('Alice')]);
      },
    );

    it('fetches both avatars for Chess.com Site PGNs and replaces a failed image with a monogram', async () => {
      const adapter = createImportAdapter();
      renderWorkspace(new FakeEngineAdapter({ manual: true }), adapter);
      await loadPosition('[Site "cHeSs.CoM"]\n' + namedPgn);

      expect.soft(avatarRequests(adapter)).toEqual([
        ['chesscom', 'alice'],
        ['chesscom', 'ben'],
      ]);
      expect.soft(avatarSources()).toEqual([avatarUrls.ben, avatarUrls.alice]);

      const aliceBar = playerBars()[1];
      const aliceAvatar = aliceBar?.querySelector('img');
      if (aliceBar && aliceAvatar) {
        fireEvent.error(aliceAvatar);
        expect(within(aliceBar).getByText('A', { exact: true })).toBeInTheDocument();
        expect(aliceBar.querySelector('img')).toBeNull();
        expect(avatarSources()[0]).toBe(avatarUrls.ben);
      }
    });

    it('uses monograms without fetching avatars for a host-spoofed Chess.com Site header', async () => {
      const adapter = createImportAdapter();
      renderWorkspace(new FakeEngineAdapter({ manual: true }), adapter);
      await loadPosition('[Site "https://chess.com.example.org"]\n' + namedPgn);

      expect.soft(adapter.fetchPlayerAvatar).not.toHaveBeenCalled();
      expect(avatarSources()).toEqual([undefined, undefined]);
      expect(barText()).toEqual([
        expect.stringMatching(/^B\s*Ben/),
        expect.stringMatching(/^A\s*Alice/),
      ]);
    });

    it.each([
      { order: 'avatars arrive before the Retry Drill finishes', slowSave: false },
      { order: 'avatars arrive during the Retry Drill solve write', slowSave: true },
    ])('preserves avatars and solved plies when $order', async ({ slowSave }) => {
      const storage = createMemoryStorage();
      const saveGameReview = vi.fn(storage.saveGameReview);
      setStorageRepository({ ...storage, saveGameReview });
      const adapter = createImportAdapter(namedPgn.replace('1. e4 *', '1. e4 f6 *'));
      const releaseAvatars = deferAvatars(adapter);
      const engine = new FakeEngineAdapter({ manual: true });
      render(
        <AnalysisWorkspace
          engineFactory={() => engine}
          gameImportAdapter={adapter}
          reviewEngineFactory={() =>
            new FakeEngineAdapter({
              positions: {
                [STARTING_FEN]: [fakeLine(1, { cp: 20 }, ['e2e4'])],
                [AFTER_E4]: [fakeLine(1, { cp: -20 }, ['e7e5'])],
              },
              fallback: [fakeLine(1, { cp: 350 }, ['d2d4'])],
            })
          }
        />,
      );
      await importAsBlack('chesscom');
      clickButton('Start Retry Drill');
      let releaseSave!: () => void;
      const saveGate = new Promise<void>((resolve) => {
        releaseSave = resolve;
      });
      if (slowSave) {
        saveGameReview.mockClear();
        saveGameReview.mockImplementationOnce(async (record, options) => {
          await saveGate;
          await storage.saveGameReview(record, options);
        });
      } else {
        await act(async () => releaseAvatars());
      }
      await act(async () => playBoardMove('e7', 'e5'));
      const expectedReview = expect.objectContaining({
        whiteAvatarUrl: avatarUrls.alice,
        blackAvatarUrl: avatarUrls.ben,
        retryCompletedPlies: [2],
      });

      if (!slowSave) {
        const savedAtCompletion = await act(async () => {
          clickButton('Finish Drill');
          // Read the completion write before an avatar effect can repair a stale record.
          return storage.listGameReviews();
        });
        expect(savedAtCompletion).toEqual([expectedReview]);
        return;
      }

      try {
        await act(async () => clickButton('Finish Drill'));
        expect(screen.getByRole('region', { name: 'Retry Drill summary' })).toBeInTheDocument();
        expect(saveGameReview).toHaveBeenNthCalledWith(
          1,
          expect.objectContaining({ retryCompletedPlies: [2] }),
          { mergeRetryCompletedPlies: true },
        );
        await act(async () => releaseAvatars());
        expect(avatarSources().sort()).toEqual([avatarUrls.alice, avatarUrls.ben]);
      } finally {
        await act(async () => releaseSave());
      }

      expect(await storage.listGameReviews()).toEqual([expectedReview]);
    });

    it('keeps late avatars and solved Retry Drill plies when reopening a stale Saved Reviews entry before list refresh finishes', async () => {
      const storage = createMemoryStorage();
      let gateList = false;
      let releaseList!: () => void;
      const listGate = new Promise<void>((resolve) => {
        releaseList = resolve;
      });
      const listGameReviews = vi.fn(async () => {
        if (gateList) await listGate;
        return storage.listGameReviews();
      });
      setStorageRepository({ ...storage, listGameReviews });
      const adapter = createImportAdapter(namedPgn.replace('1. e4 *', '1. e4 f6 *'));
      const releaseAvatars = deferAvatars(adapter);
      render(
        <AnalysisWorkspace
          engineFactory={() => new FakeEngineAdapter({ manual: true })}
          gameImportAdapter={adapter}
          reviewEngineFactory={() =>
            new FakeEngineAdapter({
              positions: {
                [STARTING_FEN]: [fakeLine(1, { cp: 20 }, ['e2e4'])],
                [AFTER_E4]: [fakeLine(1, { cp: -20 }, ['e7e5'])],
              },
              fallback: [fakeLine(1, { cp: 350 }, ['d2d4'])],
            })
          }
        />,
      );
      await importAsBlack('chesscom');
      // Hold refreshSaved() after the avatar write settles so Saved Reviews keeps the stale pre-avatar snapshot.
      gateList = true;
      try {
        await act(async () => releaseAvatars());
        fireEvent.click(screen.getByText(/Saved Reviews/));
        await act(async () => {
          fireEvent.click(screen.getByRole('button', { name: /Alice vs Ben/ }));
        });
        expect.soft(avatarSources().sort()).toEqual([avatarUrls.alice, avatarUrls.ben]);
        clickButton('Start Retry Drill');
        await act(async () => playBoardMove('e7', 'e5'));
        await act(async () => clickButton('Finish Drill'));
      } finally {
        gateList = false;
        await act(async () => releaseList());
      }

      expect(await storage.listGameReviews()).toEqual([
        expect.objectContaining({
          whiteAvatarUrl: avatarUrls.alice,
          blackAvatarUrl: avatarUrls.ben,
          retryCompletedPlies: [2],
        }),
      ]);
    });

    it('saves late Chess.com avatars for a headerless imported PGN', async () => {
      const storage = createMemoryStorage();
      setStorageRepository(storage);
      const adapter = createImportAdapter('1. e4 *');
      const releaseAvatars = deferAvatars(adapter);
      renderWorkspace(new FakeEngineAdapter({ manual: true }), adapter);
      await importAsBlack('chesscom');

      expect(await storage.listGameReviews()).toEqual([
        expect.objectContaining({
          source: 'chesscom',
          moves: [expect.objectContaining({ san: 'e4' })],
        }),
      ]);
      await act(async () => releaseAvatars());

      expect(await storage.listGameReviews()).toEqual([
        expect.objectContaining({
          whiteAvatarUrl: avatarUrls.alice,
          blackAvatarUrl: avatarUrls.ben,
        }),
      ]);
    });

    it('persists Chess.com avatars with Game Review and restores them on reopen without another fetch', async () => {
      const storage = createMemoryStorage();
      setStorageRepository(storage);
      const adapter = createImportAdapter();
      const { unmount } = renderWorkspace(new FakeEngineAdapter({ manual: true }), adapter);
      await importAsBlack('chesscom');

      const [saved] = await storage.listGameReviews();
      if (!saved) throw new Error('Expected the imported Game Review to be saved');
      expect.soft(saved).toMatchObject({
        whiteAvatarUrl: avatarUrls.alice,
        blackAvatarUrl: avatarUrls.ben,
      });
      unmount();

      // Remount with a fresh adapter so a session cache cannot stand in for persisted URLs.
      const reopenedAdapter = createImportAdapter();
      useAppStore.getState().setHandoff({
        fen: STARTING_FEN,
        sourceWorkspace: 'training-hub',
        reviewId: saved.id,
      });
      await act(async () =>
        renderWorkspace(new FakeEngineAdapter({ manual: true }), reopenedAdapter),
      );

      expect(screen.getByRole('region', { name: 'Game Review summary' })).toBeInTheDocument();
      expect.soft(avatarSources().sort()).toEqual([avatarUrls.alice, avatarUrls.ben]);
      expect(reopenedAdapter.fetchPlayerAvatar).not.toHaveBeenCalled();
    });
  });
});

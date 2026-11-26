import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { STARTING_FEN, type GameReviewRecord } from '../domain';
import { FakeEngineAdapter, fakeLine } from '../engine';
import { ImportError, type GameImportAdapter } from '../import';
import { createMemoryStorage, setStorageRepository } from '../storage';
import { resetAppStoreForTests, useAppStore } from '../store/useAppStore';
import { AnalysisWorkspace } from './AnalysisWorkspace';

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
      await user.click(screen.getByRole('button', { name: 'Next Mistake' }));
      expect(screen.getByText(/You played/)).toHaveTextContent('You played 2... g5 (Blunder)');

      await user.click(screen.getByRole('button', { name: 'Finish Drill' }));
      const summary = screen.getByRole('region', { name: 'Retry Drill summary' });
      expect(summary).toHaveTextContent('You fixed 0 of 2 mistakes.');

      await user.click(screen.getByRole('button', { name: 'Exit Drill' }));
      expect(screen.getByRole('region', { name: 'Game Review summary' })).toBeInTheDocument();
    });

    it('starts a Retry Drill straight from a Training Hub handoff', async () => {
      useAppStore.getState().setHandoff({
        fen: STARTING_FEN,
        sourceWorkspace: 'training-hub',
        reviewId: 'drill-1',
        startRetryDrill: 'black',
      });
      renderWorkspace(new FakeEngineAdapter());

      expect(await screen.findByText(/Mistake 1 of 2/)).toBeInTheDocument();
      await waitFor(() =>
        expect(screen.getByRole('region', { name: 'Interactive chess board' })).toHaveAttribute(
          'data-orientation',
          'black',
        ),
      );
    });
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
});

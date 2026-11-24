import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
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

  it('rejects a malformed PGN with a clear error and keeps the current game', async () => {
    const user = userEvent.setup();
    renderWorkspace(new FakeEngineAdapter());

    const input = screen.getByLabelText('Paste a PGN game or a FEN position');
    await user.type(input, '1. e4 e5 2. Qxf7');
    await user.click(screen.getByRole('button', { name: 'Load' }));

    expect(screen.getByRole('alert')).toHaveTextContent('"Qxf7" is not a legal move at 2.');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(currentFen()).toBe(STARTING_FEN);
    expect(screen.queryByRole('button', { name: '1. e4' })).not.toBeInTheDocument();
  });

  it('opens a handed-off PGN at the handed-off position and consumes the handoff', () => {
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
  });

  it('runs a Game Review, labels the move list, and jumps the board from the evaluation graph', async () => {
    const user = userEvent.setup();
    renderWorkspace(new FakeEngineAdapter());
    await user.type(
      screen.getByLabelText('Paste a PGN game or a FEN position'),
      '1. e4 e5 2. h4 *',
    );
    await user.click(screen.getByRole('button', { name: 'Load' }));

    await user.click(screen.getByRole('button', { name: 'Run Game Review' }));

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

  it('reopens a saved Game Review handed off from the Training Hub', async () => {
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

    renderWorkspace(new FakeEngineAdapter());

    const summary = await screen.findByRole('region', { name: 'Game Review summary' });
    expect(within(summary).getByLabelText('Black accuracy')).toHaveTextContent('12.5%');
    expect(
      within(screen.getByLabelText('Move list')).getByRole('img', { name: 'Blunder' }),
    ).toBeInTheDocument();
    expect(useAppStore.getState().handoff).toBeNull();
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
    it('fetches recent public games and loads the chosen one into Analysis', async () => {
      const user = userEvent.setup();
      const adapter: GameImportAdapter = {
        fetchRecentGames: async (platform, username) => {
          expect([platform, username]).toEqual(['lichess', 'ben']);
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
      await user.click(within(list).getByRole('button', { name: /ann \(1500\) vs ben/ }));

      expect(screen.getByRole('button', { name: '2. Nf3' })).toBeInTheDocument();
      expect(screen.getByRole('status')).toHaveTextContent('Imported from Lichess: ann vs ben');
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

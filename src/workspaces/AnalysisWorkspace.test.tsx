import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { STARTING_FEN } from '../domain';
import { FakeEngineAdapter, fakeLine } from '../engine';
import { createMemoryStorage, setStorageRepository } from '../storage';
import { resetAppStoreForTests, useAppStore } from '../store/useAppStore';
import { AnalysisWorkspace } from './AnalysisWorkspace';

const AFTER_E4 = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';

function renderWorkspace(engine: FakeEngineAdapter) {
  return render(
    <AnalysisWorkspace
      engineFactory={() => engine}
      reviewEngineFactory={() =>
        new FakeEngineAdapter({ fallback: [fakeLine(1, { cp: 20 }, ['a2a3'])] })
      }
    />,
  );
}

const currentFen = () => screen.getByText(/^[rnbqkpRNBQKP1-8/]+ [wb] /).textContent;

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
});

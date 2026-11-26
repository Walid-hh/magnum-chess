import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { Chessground } from 'chessground';
import { afterEach, expect, it, vi } from 'vitest';
import { createMemoryStorage, setStorageRepository } from '../storage';
import { resetAppStoreForTests } from '../store/useAppStore';
import { PuzzlesWorkspace } from './PuzzlesWorkspace';

vi.mock('chessground', { spy: true });

const BEFORE_G6 = 'rn1qkbnr/ppp2ppp/3p4/4p3/2B1P1b1/2N2N2/PPPP1PPP/R1BQK2R b KQkq - 3 4';
const AFTER_G6 = 'rn1qkbnr/ppp2p1p/3p2p1/4p3/2B1P1b1/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 0 5';
const AFTER_NXE5 = 'rn1qkbnr/ppp2p1p/3p2p1/4N3/2B1P1b1/2N5/PPPP1PPP/R1BQK2R b KQkq - 0 5';
const AFTER_BXD1 = 'rn1qkbnr/ppp2p1p/3p2p1/4N3/2B1P3/2N5/PPPP1PPP/R1BbK2R w KQkq - 0 6';
const AFTER_BXF7 = 'rn1qkbnr/ppp2B1p/3p2p1/4N3/4P3/2N5/PPPP1PPP/R1BbK2R b KQkq - 0 6';

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it('scrubs Puzzle history with board controls and arrow keys and resumes the same attempt', async () => {
  setStorageRepository(createMemoryStorage());
  resetAppStoreForTests();
  vi.useFakeTimers();
  vi.spyOn(Math, 'random').mockReturnValue(0);
  render(<PuzzlesWorkspace />);
  fireEvent.click(screen.getByRole('button', { name: 'Classic Puzzles' }));
  fireEvent.change(screen.getByRole('combobox', { name: 'Theme' }), {
    target: { value: 'mateIn3' },
  });
  expect(screen.getByRole('heading', { name: "Légal's Mate" })).toBeInTheDocument();

  const board = screen.getByRole('region', { name: 'Puzzle board' });
  // Use the real board's selection API because jsdom cannot produce trusted pointer events.
  const ground = vi.mocked(Chessground).mock.results.at(-1)!.value;
  await act(async () => {
    ground.selectSquare('f3');
    ground.selectSquare('e5');
    await vi.advanceTimersByTimeAsync(1);
  });
  await act(() => vi.advanceTimersByTimeAsync(450));
  expect(board).toHaveAttribute('data-fen', AFTER_BXD1);

  const navigation = within(screen.getByRole('toolbar', { name: 'Board controls' })).getByRole(
    'group',
    { name: 'Move navigation' },
  );
  const clickNavigation = (name: string) =>
    fireEvent.click(within(navigation).getByRole('button', { name }));

  clickNavigation('Previous move');
  expect(board).toHaveAttribute('data-fen', AFTER_NXE5);
  fireEvent.keyDown(document.body, { key: 'ArrowLeft' });
  expect(board).toHaveAttribute('data-fen', AFTER_G6);
  ground.selectSquare('f3');
  expect(ground.state.selected).toBeUndefined();

  fireEvent.keyDown(document.body, { key: 'ArrowRight' });
  expect(board).toHaveAttribute('data-fen', AFTER_NXE5);
  clickNavigation('Go to start');
  expect(board).toHaveAttribute('data-fen', BEFORE_G6);
  clickNavigation('Next move');
  expect(board).toHaveAttribute('data-fen', AFTER_G6);
  clickNavigation('Go to end');
  expect(board).toHaveAttribute('data-fen', AFTER_BXD1);

  await act(async () => {
    ground.selectSquare('c4');
    ground.selectSquare('f7');
    await vi.advanceTimersByTimeAsync(1);
  });
  expect(board).toHaveAttribute('data-fen', AFTER_BXF7);
  expect(screen.getByRole('status')).toHaveTextContent('Correct! Keep going.');
});

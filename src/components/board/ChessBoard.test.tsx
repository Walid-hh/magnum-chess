import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { STARTING_FEN } from '../../domain';
import { ChessBoard } from './ChessBoard';
import { PromotionPicker } from './PromotionPicker';

describe('ChessBoard ergonomics', () => {
  it('dispatches keyboard navigation arrows and ignores them while typing in an input', async () => {
    const user = userEvent.setup();
    const onNavigate = vi.fn();

    render(
      <div>
        <input aria-label="PGN input" />
        <ChessBoard fen={STARTING_FEN} enableKeyboardNavigation onNavigate={onNavigate} />
      </div>,
    );

    await user.keyboard('{ArrowLeft}{ArrowRight}{ArrowUp}{ArrowDown}{Home}{End}');
    expect(onNavigate.mock.calls.map(([dir]) => dir)).toEqual([
      'prev',
      'next',
      'start',
      'end',
      'start',
      'end',
    ]);

    onNavigate.mockClear();
    const input = screen.getByLabelText('PGN input');
    await user.click(input);
    await user.keyboard('{ArrowLeft}{ArrowRight}');
    expect(onNavigate).not.toHaveBeenCalled();
  });

  it('toggles board flip, coordinate labels, and sound effects from the board toolbar', async () => {
    const user = userEvent.setup();
    const onOrientationChange = vi.fn();
    const onToggleCoordinates = vi.fn();
    const onToggleSound = vi.fn();

    render(
      <ChessBoard
        fen={STARTING_FEN}
        orientation="white"
        showCoordinates
        soundEnabled
        showControls
        onOrientationChange={onOrientationChange}
        onToggleCoordinates={onToggleCoordinates}
        onToggleSound={onToggleSound}
      />,
    );

    await user.click(screen.getByRole('button', { name: /flip board/i }));
    expect(onOrientationChange).toHaveBeenCalledWith('black');

    await user.click(screen.getByRole('button', { name: /coordinates/i }));
    expect(onToggleCoordinates).toHaveBeenCalledWith(false);

    await user.click(screen.getByRole('button', { name: /sound/i }));
    expect(onToggleSound).toHaveBeenCalledWith(false);
  });
});

describe('PromotionPicker', () => {
  it('lets the player choose an underpromotion piece (Knight) and cancels on Escape', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const onCancel = vi.fn();

    render(
      <PromotionPicker
        color="white"
        square="e8"
        orientation="white"
        onSelect={onSelect}
        onCancel={onCancel}
      />,
    );

    expect(screen.getByRole('button', { name: /queen/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /rook/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /bishop/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /knight/i }));
    expect(onSelect).toHaveBeenCalledWith('n');

    await user.keyboard('{Escape}');
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});

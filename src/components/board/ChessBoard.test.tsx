import { createEvent, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Chessground } from 'chessground';
import type { Key } from 'chessground/types';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { STARTING_FEN, type MoveClassification } from '../../domain';
import { playChessSound } from '../../lib/sound';
import { ChessBoard } from './ChessBoard';
import { PromotionPicker } from './PromotionPicker';

vi.mock('chessground', { spy: true });
vi.mock('../../lib/sound', { spy: true });

describe('ChessBoard ergonomics', () => {
  it('restores the position silently when onMove rejects a move', () => {
    const placement = '4k3/8/8/8/8/8/4R3/K7';
    const onMove = vi.fn(() => false);
    vi.mocked(playChessSound).mockClear();
    render(<ChessBoard fen={`${placement} b - - 1 1`} lastMove={['e1', 'e2']} onMove={onMove} />);

    const ground = vi.mocked(Chessground).mock.results.at(-1)?.value;
    const after = ground?.state.movable.events.after;
    if (!ground || !after) throw new Error('Expected a mounted Chessground with a move handler');

    ground.move('e8', 'd8');
    expect(ground.getFen()).toBe('3k4/8/8/8/8/8/4R3/K7');
    // The public move API leaves these fields intact, unlike an interactive move.
    ground.state.turnColor = 'white';
    ground.state.movable.dests = undefined;
    after('e8', 'd8', { premove: false });

    expect(onMove).toHaveBeenCalledOnce();
    expect(ground.getFen()).toBe(placement);
    expect(ground.state.turnColor).toBe('black');
    expect(ground.state.check).toBe('e8');
    expect(ground.state.lastMove).toEqual(['e1', 'e2']);
    expect(ground.state.movable.dests?.size).toBe(1);
    expect(ground.state.movable.dests?.get('e8')?.toSorted()).toEqual(['d7', 'd8', 'f7', 'f8']);
    expect(playChessSound).not.toHaveBeenCalled();
  });

  it('dispatches keyboard navigation arrows and ignores them while typing in an input', async () => {
    const user = userEvent.setup();
    const onNavigate = vi.fn();

    render(
      <div>
        <input aria-label="PGN input" />
        <ChessBoard fen={STARTING_FEN} enableKeyboardNavigation onNavigate={onNavigate} />
      </div>,
    );

    await user.keyboard('{ArrowLeft}{ArrowRight}');
    const board = screen.getByRole('region', { name: 'Interactive chess board' });
    board.tabIndex = -1;
    board.focus();
    await user.keyboard('{ArrowUp}{ArrowDown}{Home}{End}');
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

  it.each([
    {
      context: 'a focused tab',
      controls: (
        <div role="tablist">
          <button role="tab">Paste PGN / FEN</button>
        </div>
      ),
      focus: 'Paste PGN / FEN',
      keys: ['ArrowLeft', 'ArrowRight'],
    },
    {
      context: 'an open Appearance popover',
      controls: <div role="dialog" aria-label="Appearance" />,
      focus: 'Page content',
      keys: ['ArrowLeft', 'ArrowRight'],
    },
    {
      context: 'an open modal',
      controls: <div role="dialog" aria-modal="true" aria-label="Import game" />,
      focus: 'Page content',
      keys: ['ArrowLeft', 'ArrowRight'],
    },
    {
      context: 'vertical scrolling outside the board',
      controls: null,
      focus: 'Page content',
      keys: ['ArrowUp', 'ArrowDown'],
    },
  ])('leaves keyboard events alone during $context', ({ controls, focus, keys }) => {
    const onNavigate = vi.fn();

    render(
      <>
        <button>Page content</button>
        {controls}
        <ChessBoard fen={STARTING_FEN} enableKeyboardNavigation onNavigate={onNavigate} />
      </>,
    );

    const target = screen.getByRole(focus === 'Page content' ? 'button' : 'tab', { name: focus });
    target.focus();
    for (const key of keys) {
      const event = createEvent.keyDown(target, { key, bubbles: true, cancelable: true });
      fireEvent(target, event);
      expect.soft(event.defaultPrevented, key).toBe(false);
    }
    expect(onNavigate.mock.calls).toEqual([]);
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

    await user.click(screen.getByRole('button', { name: 'Hide coordinates' }));
    expect(onToggleCoordinates).toHaveBeenCalledWith(false);

    await user.click(screen.getByRole('button', { name: /sound/i }));
    expect(onToggleSound).toHaveBeenCalledWith(false);
  });

  it('adds and removes Chessground coordinate labels in the DOM when showCoordinates changes', () => {
    const { container, rerender } = render(<ChessBoard fen={STARTING_FEN} showCoordinates />);
    expect(container.querySelectorAll('coords').length).toBeGreaterThan(0);

    rerender(<ChessBoard fen={STARTING_FEN} showCoordinates={false} />);
    expect(container.querySelectorAll('coords').length).toBe(0);

    rerender(<ChessBoard fen={STARTING_FEN} showCoordinates />);
    expect(container.querySelectorAll('coords').length).toBeGreaterThan(0);
  });

  it.each([
    { showCoordinates: false, showSquareCoordinates: false },
    { showCoordinates: true, showSquareCoordinates: false },
    { showCoordinates: false, showSquareCoordinates: true },
    { showCoordinates: true, showSquareCoordinates: true },
  ])(
    'renders coordinate layers independently (Coords=$showCoordinates, Square Coords=$showSquareCoordinates)',
    ({ showCoordinates, showSquareCoordinates }) => {
      const coordinateProps = { showCoordinates, showSquareCoordinates };
      render(<ChessBoard fen={STARTING_FEN} {...coordinateProps} />);

      const stage = screen.getByRole('region', { name: 'Interactive chess board' });
      expect(stage.querySelector('coords') !== null).toBe(showCoordinates);
      const overlays = stage.querySelectorAll('.square-coords-overlay');
      expect(overlays).toHaveLength(showSquareCoordinates ? 1 : 0);
      expect(
        stage.querySelectorAll('.square-coords-overlay span.square-coord[data-square]'),
      ).toHaveLength(showSquareCoordinates ? 64 : 0);
      expect(stage).toHaveAttribute(
        'data-square-coordinates',
        showSquareCoordinates ? 'on' : 'off',
      );
    },
  );

  it.each([
    {
      showCoordinates: true,
      showSquareCoordinates: false,
      coordsName: 'Hide coordinates',
      squareCoordsName: 'Show square coordinates',
      nextCoords: false,
      nextSquareCoords: true,
    },
    {
      showCoordinates: false,
      showSquareCoordinates: true,
      coordsName: 'Show coordinates',
      squareCoordsName: 'Hide square coordinates',
      nextCoords: true,
      nextSquareCoords: false,
    },
  ])(
    'routes coordinate toolbar clicks independently (Square Coords=$showSquareCoordinates)',
    async ({
      showCoordinates,
      showSquareCoordinates,
      coordsName,
      squareCoordsName,
      nextCoords,
      nextSquareCoords,
    }) => {
      const user = userEvent.setup();
      const onToggleCoordinates = vi.fn();
      const onToggleSquareCoordinates = vi.fn();
      const coordinateProps = {
        showCoordinates,
        showSquareCoordinates,
        onToggleCoordinates,
        onToggleSquareCoordinates,
      };
      render(<ChessBoard fen={STARTING_FEN} showControls {...coordinateProps} />);

      const toolbar = within(screen.getByRole('toolbar', { name: 'Board controls' }));
      const squareCoords = toolbar.getByRole('button', { name: squareCoordsName });
      const coords = toolbar.getByRole('button', { name: coordsName });
      expect(within(squareCoords).getByText('Square Coords')).toBeVisible();
      expect(squareCoords).toHaveAttribute('aria-pressed', String(showSquareCoordinates));

      await user.click(squareCoords);
      expect(onToggleSquareCoordinates.mock.calls).toEqual([[nextSquareCoords]]);
      expect(onToggleCoordinates).not.toHaveBeenCalled();

      onToggleSquareCoordinates.mockClear();
      await user.click(coords);
      expect(onToggleCoordinates.mock.calls).toEqual([[nextCoords]]);
      expect(onToggleSquareCoordinates).not.toHaveBeenCalled();
    },
  );

  it('labels all 64 squares in display order and reverses the order when the board flips', () => {
    const coordinateProps = { showSquareCoordinates: true };
    const { container, rerender } = render(
      <ChessBoard fen={STARTING_FEN} orientation="white" {...coordinateProps} />,
    );
    const whiteSquareOrder = [
      'a8 b8 c8 d8 e8 f8 g8 h8',
      'a7 b7 c7 d7 e7 f7 g7 h7',
      'a6 b6 c6 d6 e6 f6 g6 h6',
      'a5 b5 c5 d5 e5 f5 g5 h5',
      'a4 b4 c4 d4 e4 f4 g4 h4',
      'a3 b3 c3 d3 e3 f3 g3 h3',
      'a2 b2 c2 d2 e2 f2 g2 h2',
      'a1 b1 c1 d1 e1 f1 g1 h1',
    ]
      .join(' ')
      .split(' ');
    const readSquareLabels = () =>
      Array.from(
        container.querySelectorAll('.square-coords-overlay span.square-coord[data-square]'),
        (cell) => [cell.getAttribute('data-square'), cell.textContent],
      );

    expect(readSquareLabels()).toEqual(whiteSquareOrder.map((square) => [square, square]));

    rerender(<ChessBoard fen={STARTING_FEN} orientation="black" {...coordinateProps} />);

    const blackSquareOrder = [...whiteSquareOrder].reverse();
    expect(readSquareLabels()).toEqual(blackSquareOrder.map((square) => [square, square]));
  });

  it('dispatches move navigation from the board toolbar and disables it at the corresponding boundary', async () => {
    const user = userEvent.setup();
    const onNavigate = vi.fn();
    const startNavigation = { showNavigation: true, canGoBack: false, canGoForward: true };
    const { rerender } = render(
      <ChessBoard fen={STARTING_FEN} showControls onNavigate={onNavigate} {...startNavigation} />,
    );

    const toolbar = screen.getByRole('toolbar', { name: 'Board controls' });
    const group = within(toolbar).getByRole('group', { name: 'Move navigation' });
    const start = within(group).getByRole('button', { name: 'Go to start' });
    const previous = within(group).getByRole('button', { name: 'Previous move' });
    const next = within(group).getByRole('button', { name: 'Next move' });
    const end = within(group).getByRole('button', { name: 'Go to end' });

    expect(start).toBeDisabled();
    expect(previous).toBeDisabled();
    await user.click(next);
    await user.click(end);

    const endNavigation = { showNavigation: true, canGoBack: true, canGoForward: false };
    rerender(
      <ChessBoard fen={STARTING_FEN} showControls onNavigate={onNavigate} {...endNavigation} />,
    );

    expect(next).toBeDisabled();
    expect(end).toBeDisabled();
    await user.click(previous);
    await user.click(start);
    expect(onNavigate.mock.calls).toEqual([['next'], ['end'], ['prev'], ['start']]);
  });
});

describe('on-board Move Classification badge', () => {
  const destination: Key = 'c4';
  const positionAfterC4 = 'rnbqkbnr/pppppppp/8/8/2P5/8/PP1PPPPP/RNBQKBNR b KQkq - 0 1';
  const badgeProps = (classification: MoveClassification) => ({
    classificationBadge: { square: destination, classification },
  });

  it.each([
    ['Book', 'Bk'],
    ['Brilliant', '!!'],
    ['Best', '★'],
    ['Good', '✓'],
    ['Inaccuracy', '?!'],
    ['Mistake', '?'],
    ['Miss', '✕'],
    ['Blunder', '??'],
  ] as const)(
    'renders the %s Move Classification badge as %s on the destination square',
    (classification, glyph) => {
      const { container } = render(
        <ChessBoard fen={positionAfterC4} {...badgeProps(classification)} />,
      );

      const badges = container.querySelectorAll('[data-classification]');
      expect(badges).toHaveLength(1);
      expect(badges[0]).toHaveAttribute('data-classification', classification);
      expect(badges[0]).toHaveAttribute('aria-label', classification);
      expect(badges[0]).toHaveAttribute('data-square', 'c4');
      expect(badges[0]?.textContent).toBe(glyph);
    },
  );

  it('moves the Move Classification badge to the flipped destination square', () => {
    const props = badgeProps('Best');
    const { container, rerender } = render(
      <ChessBoard fen={positionAfterC4} orientation="white" {...props} />,
    );

    const badge = container.querySelector('[data-classification]');
    expect(badge, 'Expected the Move Classification badge before flipping').not.toBeNull();
    expect(badge).toHaveStyle({
      gridRow: '5',
      gridColumn: '3',
    });

    rerender(<ChessBoard fen={positionAfterC4} orientation="black" {...props} />);

    const flippedBadge = container.querySelector('[data-classification]');
    expect(flippedBadge).toHaveAttribute('data-square', 'c4');
    expect(flippedBadge).toHaveStyle({
      gridRow: '4',
      gridColumn: '6',
    });
  });

  it('shows no Move Classification badge when the badge prop is omitted or null', () => {
    const { container, rerender } = render(<ChessBoard fen={positionAfterC4} />);
    expect(container.querySelector('[data-classification]')).not.toBeInTheDocument();

    const props = { classificationBadge: null };
    rerender(<ChessBoard fen={positionAfterC4} {...props} />);
    expect(container.querySelector('[data-classification]')).not.toBeInTheDocument();
  });
});

describe('PromotionPicker', () => {
  it('renders promotion choices through the active Piece Set with the moving side’s color', () => {
    render(
      <PromotionPicker
        color="black"
        square="e1"
        orientation="white"
        onSelect={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    const picker = within(screen.getByRole('dialog', { name: 'Choose promotion piece' }));
    for (const [name, role] of [
      ['Queen', 'queen'],
      ['Rook', 'rook'],
      ['Bishop', 'bishop'],
      ['Knight', 'knight'],
    ]) {
      const choice = picker.getByRole('button', { name: `Promote to ${name}` });
      expect(choice.querySelector(`.cg-wrap piece.${role}.black`), name).toBeInTheDocument();
    }
  });

  it('focuses Queen when the promotion dialog opens', () => {
    render(
      <PromotionPicker
        color="white"
        square="e8"
        orientation="white"
        onSelect={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: 'Promote to Queen' })).toHaveFocus();
  });

  it('wraps Tab and Shift+Tab at the ends of the promotion choices', async () => {
    const user = userEvent.setup();
    render(
      <>
        <button>Before promotion</button>
        <PromotionPicker
          color="white"
          square="e8"
          orientation="white"
          onSelect={vi.fn()}
          onCancel={vi.fn()}
        />
        <button>After promotion</button>
      </>,
    );

    const queen = screen.getByRole('button', { name: 'Promote to Queen' });
    const knight = screen.getByRole('button', { name: 'Promote to Knight' });
    knight.focus();
    await user.tab();
    expect.soft(queen, 'Tab from Knight').toHaveFocus();

    queen.focus();
    await user.tab({ shift: true });
    expect(knight, 'Shift+Tab from Queen').toHaveFocus();
  });

  it.each(['Escape', 'selecting Knight'] as const)(
    'restores focus to the prior control after %s',
    async (dismissal) => {
      const user = userEvent.setup();
      const onSelect = vi.fn();
      const onCancel = vi.fn();
      function PromotionFlow() {
        const [open, setOpen] = useState(false);
        return (
          <>
            <button onClick={() => setOpen(true)}>Open promotion</button>
            {open && (
              <PromotionPicker
                color="white"
                square="e8"
                orientation="white"
                onSelect={(piece) => {
                  onSelect(piece);
                  setOpen(false);
                }}
                onCancel={() => {
                  onCancel();
                  setOpen(false);
                }}
              />
            )}
          </>
        );
      }
      render(<PromotionFlow />);

      const opener = screen.getByRole('button', { name: 'Open promotion' });
      await user.click(opener);
      const knight = screen.getByRole('button', { name: 'Promote to Knight' });
      if (dismissal === 'Escape') {
        knight.focus();
        await user.keyboard('{Escape}');
        expect(onCancel).toHaveBeenCalledOnce();
      } else {
        await user.click(knight);
        expect(onSelect).toHaveBeenCalledWith('n');
      }

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(opener).toHaveFocus();
    },
  );
});

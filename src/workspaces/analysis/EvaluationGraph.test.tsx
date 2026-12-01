import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Chess } from 'chess.js';
import { useState } from 'react';
import { expect, it, vi } from 'vitest';
import type { EvaluatedMove } from '../../domain';
import { EvaluationGraph } from './EvaluationGraph';

const game = new Chess();
game.loadPgn('1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7');
const moves: EvaluatedMove[] = game.history({ verbose: true }).map((move, index) => ({
  ply: index + 1,
  san: move.san,
  uci: move.from + move.to,
  fen: move.after,
  classification: 'Good',
  evalCp: 20,
  mateIn: null,
}));

it('keeps the Game Review graph to one Tab stop as the active ply changes', () => {
  const onSelectPly = vi.fn();
  const { rerender } = render(
    <EvaluationGraph moves={moves} activePly={3} onSelectPly={onSelectPly} />,
  );
  const graph = screen.getByRole('group', { name: 'Evaluation graph' });

  const tabStops = () => graph.querySelectorAll('[tabindex="0"]');
  expect.soft(tabStops(), 'with Nf3 active').toHaveLength(1);
  expect(screen.getByRole('button', { name: /Nf3/ })).toHaveAttribute('tabindex', '0');

  rerender(<EvaluationGraph moves={moves} activePly={4} onSelectPly={onSelectPly} />);
  expect.soft(tabStops(), 'with Nc6 active').toHaveLength(1);
  expect(screen.getByRole('button', { name: /Nc6/ })).toHaveAttribute('tabindex', '0');
});

it('steps one ply per horizontal arrow without leaking the key to board shortcuts', async () => {
  const user = userEvent.setup();
  const onSelectPly = vi.fn();
  const onGlobalKeyDown = vi.fn();
  function ReviewGraph() {
    const [activePly, setActivePly] = useState(3);
    return (
      <EvaluationGraph
        moves={moves}
        activePly={activePly}
        onSelectPly={(ply) => {
          onSelectPly(ply);
          setActivePly(ply);
        }}
      />
    );
  }
  render(<ReviewGraph />);
  screen.getByRole('button', { name: /Nf3/ }).focus();

  window.addEventListener('keydown', onGlobalKeyDown);
  try {
    await user.keyboard('{ArrowRight}');
    expect.soft(onSelectPly.mock.calls).toEqual([[4]]);
    expect.soft(screen.getByRole('button', { name: /Nc6/ })).toHaveFocus();
    await user.keyboard('{ArrowLeft}');
    expect.soft(onSelectPly.mock.calls).toEqual([[4], [3]]);
    expect.soft(screen.getByRole('button', { name: /Nf3/ })).toHaveFocus();
    expect(onGlobalKeyDown).not.toHaveBeenCalled();
  } finally {
    window.removeEventListener('keydown', onGlobalKeyDown);
  }
});

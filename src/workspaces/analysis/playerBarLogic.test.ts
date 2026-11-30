import { expect, it } from 'vitest';
import { computeCapturedMaterial, resolveAnalysisPlayers } from './playerBarLogic';

it('shows no captured material or advantage for malformed FENs', () => {
  const emptyMaterial = {
    white: { captured: [], advantage: 0 },
    black: { captured: [], advantage: 0 },
  };
  expect.soft(computeCapturedMaterial('8/8/8/8/8/8/8/8 w - - 0 1')).toEqual(emptyMaterial);
  expect(computeCapturedMaterial('4k3/7/8/8/8/8/8/4K3 w - - 0 1')).toEqual(emptyMaterial);
});

it('uses anonymous White when a saved Game Review has a non-string White player', () => {
  const players = resolveAnalysisPlayers({
    headers: {},
    review: {
      id: 'review-1',
      title: 'Untitled game',
      pgn: '1. e4 *',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
      moves: [],
      retryCompletedPlies: [],
      whitePlayer: 42 as unknown as string,
    },
  });

  expect(players.white).toMatchObject({ name: 'White', isAnonymous: true });
});

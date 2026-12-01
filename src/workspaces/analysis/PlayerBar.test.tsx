import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, expect, it } from 'vitest';
import type { PieceSetId } from '../../domain';
import { createMemoryStorage, setStorageRepository } from '../../storage';
import { resetAppStoreForTests, useAppStore } from '../../store/useAppStore';
import { PlayerBar } from './PlayerBar';

beforeEach(() => {
  setStorageRepository(createMemoryStorage());
  resetAppStoreForTests();
});

afterEach(resetAppStoreForTests);

it('uses the active Piece Set for both anonymous Player Bar kings as it changes', async () => {
  const material = { captured: [], advantage: 0 };
  const anonymous = { isAnonymous: true, monogram: '', monogramBg: '' };
  const { container } = render(
    <>
      <PlayerBar
        player={{ ...anonymous, side: 'white', name: 'White' }}
        material={material}
        position="bottom"
      />
      <PlayerBar
        player={{ ...anonymous, side: 'black', name: 'Black' }}
        material={material}
        position="top"
      />
    </>,
  );

  function expectKingsInPieceSet(pieceSet: PieceSetId) {
    for (const side of ['white', 'black']) {
      // These are the DOM hooks the shared board-piece artwork needs.
      const selector = `:root[data-piece-set="${pieceSet}"] .cg-wrap piece.king.${side}`;
      expect(container.querySelectorAll(selector), `${pieceSet} ${side} king`).toHaveLength(1);
    }
  }

  expectKingsInPieceSet('classic');
  await act(() => useAppStore.getState().setPieceSet('atelier'));
  expectKingsInPieceSet('atelier');
  await act(() => useAppStore.getState().setPieceSet('modern'));
  expectKingsInPieceSet('modern');
});

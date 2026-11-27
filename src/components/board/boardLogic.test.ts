import { describe, expect, it } from 'vitest';
import {
  applyBoardMove,
  computeLegalDests,
  isPromotionMove,
  resolveNavigationPly,
} from './boardLogic';

describe('boardLogic', () => {
  const whitePromoFen = '8/4P1k1/8/8/8/8/8/4K3 w - - 0 1';
  const blackPromoFen = '4k3/8/8/8/8/8/4p1K1/8 b - - 0 1';
  const rookToBackRankFen = '8/4R1k1/8/8/8/8/8/4K3 w - - 0 1';

  it.each([
    {
      label: 'white pawn moving from 7th to 8th rank',
      fen: whitePromoFen,
      from: 'e7',
      to: 'e8',
      expected: true,
    },
    {
      label: 'black pawn moving from 2nd to 1st rank',
      fen: blackPromoFen,
      from: 'e2',
      to: 'e1',
      expected: true,
    },
    {
      label: 'rook moving from 7th to 8th rank',
      fen: rookToBackRankFen,
      from: 'e7',
      to: 'e8',
      expected: false,
    },
    {
      label: 'regular opening pawn push',
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
      from: 'e2',
      to: 'e4',
      expected: false,
    },
  ] as const)('detects promotion for $label', ({ fen, from, to, expected }) => {
    expect(isPromotionMove(fen, from, to)).toBe(expected);
  });

  it('applies underpromotion moves and computes sound/flags accurately', () => {
    const result = applyBoardMove(whitePromoFen, 'e7', 'e8', 'n');
    expect(result).not.toBeNull();
    expect(result?.san).toBe('e8=N+');
    expect(result?.uci).toBe('e7e8n');
    expect(result?.promotion).toBe('n');
    expect(result?.isPromotion).toBe(true);
    expect(result?.isCheck).toBe(true);
    expect(result?.isCheckmate).toBe(false);
    expect(result?.fen).toContain('4N3/');
  });

  it('marks the Qh4# move in Fool’s Mate as checkmate', () => {
    const beforeMate = 'rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq g3 0 2';

    expect(applyBoardMove(beforeMate, 'd8', 'h4')).toMatchObject({
      san: 'Qh4#',
      isCheckmate: true,
    });
  });

  it('rejects illegal moves by returning null without throwing', () => {
    const result = applyBoardMove(
      'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
      'e2',
      'e5',
    );
    expect(result).toBeNull();
  });

  it('computes legal destination squares for the side to move and returns empty map for invalid FEN', () => {
    const dests = computeLegalDests('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
    expect(dests.get('e2')).toEqual(expect.arrayContaining(['e3', 'e4']));
    expect(dests.get('g1')).toEqual(expect.arrayContaining(['f3', 'h3']));
    expect(dests.has('e7')).toBe(false);

    expect(computeLegalDests('not-a-fen').size).toBe(0);
  });

  it.each([
    { key: 'ArrowLeft', ply: 3, max: 10, expected: 2 },
    { key: 'ArrowLeft', ply: 0, max: 10, expected: 0 },
    { key: 'ArrowRight', ply: 3, max: 10, expected: 4 },
    { key: 'ArrowRight', ply: 10, max: 10, expected: 10 },
    { key: 'ArrowUp', ply: 5, max: 10, expected: 0 },
    { key: 'ArrowDown', ply: 5, max: 10, expected: 10 },
    { key: 'Enter', ply: 5, max: 10, expected: null },
  ])('maps $key from ply $ply/$max to $expected', ({ key, ply, max, expected }) => {
    expect(resolveNavigationPly(ply, max, key)).toBe(expected);
  });
});

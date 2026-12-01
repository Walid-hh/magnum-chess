import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import type { EvaluatedMove, GameReviewRecord, MoveClassification } from '../domain';
import { FakeEngineAdapter, fakeLine } from '../engine';
import { blackMistakesReview } from '../test/fixtures/gameReviews';
import {
  createRetryDrill,
  evaluateRetryAttempt,
  extractRetryDrillMoments,
  nextRetryMoment,
  recordRetryAttempt,
  requestRetryHint,
  retryDrillHint,
  revealRetryBest,
  summarizeRetryDrill,
  type RetryAttempt,
  type RetryDrillMoment,
} from './retryDrill';

const SANS = ['e4', 'e5', 'Qh5', 'Nc6', 'Bc4', 'Nf6', 'Qxf7#'];
const CLASSIFICATIONS: MoveClassification[] = [
  'Book',
  'Good',
  'Inaccuracy',
  'Miss',
  'Mistake',
  'Blunder',
  'Best',
];

function fenAfter(sans: string[]): string {
  const chess = new Chess();
  for (const san of sans) chess.move(san);
  return chess.fen();
}

function review(): GameReviewRecord {
  const chess = new Chess();
  const moves: EvaluatedMove[] = SANS.map((san, index) => {
    const move = chess.move(san);
    return {
      ply: index + 1,
      san,
      uci: `${move.from}${move.to}`,
      fen: chess.fen(),
      classification: CLASSIFICATIONS[index] as MoveClassification,
      evalCp: 0,
      mateIn: null,
      bestMoveUci: 'b1c3',
      bestMoveSan: 'Nc3',
    };
  });
  return {
    id: 'r1',
    title: 'Ann vs Ben',
    pgn: '1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7# 1-0',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    moves,
    retryCompletedPlies: [],
  };
}

describe('Retry Drill moments', () => {
  it.each([
    { side: 'white' as const, plies: [3, 5] },
    { side: 'black' as const, plies: [4, 6] },
    { side: 'both' as const, plies: [3, 4, 5, 6] },
  ])(
    'generates a Retry Drill for $side only from Inaccuracy, Mistake, Miss and Blunder moves',
    ({ side, plies }) => {
      expect(extractRetryDrillMoments(review(), side).map((m) => m.ply)).toEqual(plies);
    },
  );

  it('omits solved plies when resuming and includes them when explicitly replaying all', () => {
    const savedReview = blackMistakesReview({ retryCompletedPlies: [2] });
    const extractQueue: (
      review: GameReviewRecord,
      side: 'black',
      mode: 'remaining' | 'all',
    ) => RetryDrillMoment[] = extractRetryDrillMoments;

    expect(extractQueue(savedReview, 'black', 'all').map(({ ply }) => ply)).toEqual([2, 4]);
    expect(extractQueue(savedReview, 'black', 'remaining').map(({ ply }) => ply)).toEqual([4]);
  });

  it('starts each moment from the position before the mistake', () => {
    const [moment] = extractRetryDrillMoments(review(), 'black');
    expect(moment?.fenBefore).toBe(fenAfter(['e4', 'e5', 'Qh5']));
    expect(moment?.playedSan).toBe('Nc6');
  });

  it('finds mistakes in a game that starts from a Black-to-move FEN at move 12', () => {
    const start = '4k3/8/8/8/8/8/4P3/4K3 b - - 0 12';
    const afterKd7 = '8/3k4/8/8/8/8/4P3/4K3 w - - 1 13';
    const move = (ply: number, san: string, uci: string, classification: MoveClassification) =>
      ({ ply, san, uci, fen: '', classification, evalCp: 0, mateIn: null }) as EvaluatedMove;
    const custom: GameReviewRecord = {
      ...review(),
      pgn: `[SetUp "1"]\n[FEN "${start}"]\n\n12... Kd7 13. e4 Ke6 *`,
      moves: [
        move(24, 'Kd7', 'e8d7', 'Mistake'),
        move(25, 'e4', 'e2e4', 'Blunder'),
        move(26, 'Ke6', 'd7e6', 'Best'),
      ],
    };

    const moments = extractRetryDrillMoments(custom, 'both');
    expect(moments.map((m) => [m.ply, m.side, m.fenBefore])).toEqual([
      [24, 'black', start],
      [25, 'white', afterKd7],
    ]);
  });
});

// White to move after 1. e4 e5; the game's 2. Qh5 was the Inaccuracy, Nf3 is best.
const WHITE_MOMENT: RetryDrillMoment = {
  ply: 3,
  side: 'white',
  fenBefore: fenAfter(['e4', 'e5']),
  playedUci: 'd1h5',
  playedSan: 'Qh5',
  classification: 'Inaccuracy',
  bestMoveUci: 'g1f3',
  bestMoveSan: 'Nf3',
};
// Black to move after 1. e4 e5 2. Qh5; the game's Nc6 was the Miss, g6 is best.
const BLACK_MOMENT: RetryDrillMoment = {
  ply: 4,
  side: 'black',
  fenBefore: fenAfter(['e4', 'e5', 'Qh5']),
  playedUci: 'b8c6',
  playedSan: 'Nc6',
  classification: 'Miss',
  bestMoveUci: 'g7g6',
  bestMoveSan: 'g6',
};

function engineFor(
  moment: RetryDrillMoment,
  bestCp: number,
  attemptSan: string,
  attemptCp: number,
) {
  const chess = new Chess(moment.fenBefore);
  chess.move(attemptSan);
  return new FakeEngineAdapter({
    positions: {
      [moment.fenBefore]: [fakeLine(1, { cp: bestCp }, [moment.bestMoveUci as string])],
      [chess.fen()]: [fakeLine(1, { cp: attemptCp }, ['a7a6'])],
    },
  });
}

describe('Retry Drill attempts', () => {
  it("accepts the engine's best move without consulting Stockfish", async () => {
    const result = await evaluateRetryAttempt(null, WHITE_MOMENT, 'g1f3');
    expect(result.verdict).toBe('accepted');
  });

  it.each([
    // +0.50 → +0.20: ~2.7% expected points lost, inside the 4% tolerance.
    {
      name: 'a near-best move',
      moment: WHITE_MOMENT,
      uci: 'b1c3',
      san: 'Nc3',
      best: 50,
      after: 20,
      verdict: 'accepted',
      cpLoss: 30,
    },
    // +0.50 → -0.60: ~10% expected points lost.
    {
      name: 'a weaker move',
      moment: WHITE_MOMENT,
      uci: 'f2f3',
      san: 'f3',
      best: 50,
      after: -60,
      verdict: 'rejected',
      cpLoss: 110,
    },
    // Black's view: White going from +1.00 to +4.00 is a big loss for Black, not a gain.
    {
      name: 'a weaker move for Black',
      moment: BLACK_MOMENT,
      uci: 'a7a6',
      san: 'a6',
      best: 100,
      after: 400,
      verdict: 'rejected',
      cpLoss: 300,
    },
  ])('judges $name against the best move with the forgiving tolerance', async (row) => {
    const engine = engineFor(row.moment, row.best, row.san, row.after);
    const result = await evaluateRetryAttempt(engine, row.moment, row.uci);
    expect(result.verdict).toBe(row.verdict);
    expect(result.cpLoss).toBe(row.cpLoss);
  });

  it('rejects replaying the game move and refuses illegal moves', async () => {
    const engine = new FakeEngineAdapter({ fallback: [fakeLine(1, { cp: 500 }, ['a2a3'])] });
    expect((await evaluateRetryAttempt(engine, WHITE_MOMENT, 'd1h5')).verdict).toBe('rejected');
    expect((await evaluateRetryAttempt(engine, WHITE_MOMENT, 'e4e6')).verdict).toBe('illegal');
  });
});

describe('Retry Drill progression', () => {
  const attempt = (verdict: RetryAttempt['verdict']): RetryAttempt => ({
    verdict,
    uci: 'g1f3',
    expectedPointsLoss: 0,
    cpLoss: 0,
    message: '',
  });

  it('walks hint, reveal and skip through every mistake and summarizes the drill', () => {
    const moments = [3, 4, 5, 6, 7].map((ply) => ({ ...WHITE_MOMENT, ply }));
    let state = createRetryDrill(moments);

    // Ply 3: solved on the first try.
    state = recordRetryAttempt(state, attempt('accepted'));
    state = nextRetryMoment(state);

    // Ply 4: a miss, then the piece hint, then the arrow, then solved.
    state = recordRetryAttempt(state, attempt('rejected'));
    state = requestRetryHint(state);
    expect(retryDrillHint(state)).toEqual({ square: 'g1' });
    state = requestRetryHint(state);
    expect(retryDrillHint(state)).toEqual({ square: 'g1', arrow: { from: 'g1', to: 'f3' } });
    state = recordRetryAttempt(state, attempt('accepted'));
    state = nextRetryMoment(state);

    // Ply 5: best move shown, then played — still counts as revealed.
    state = revealRetryBest(state);
    state = recordRetryAttempt(state, attempt('accepted'));
    state = nextRetryMoment(state);

    // Ply 6: skipped.
    state = nextRetryMoment(state);

    // Ply 7: solved on the second try without help.
    state = recordRetryAttempt(state, attempt('rejected'));
    state = recordRetryAttempt(state, attempt('accepted'));
    state = nextRetryMoment(state);

    expect(summarizeRetryDrill(state)).toEqual({
      total: 5,
      solved: 3,
      solvedFirstTry: 1,
      solvedWithHint: 1,
      revealed: 1,
      skipped: 1,
      solvedPlies: [3, 4, 7],
    });
  });
});

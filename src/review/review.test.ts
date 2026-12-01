import { Chess } from 'chess.js';
import { describe, expect, it, vi } from 'vitest';
import { STARTING_FEN } from '../domain';
import {
  FakeEngineAdapter,
  fakeLine,
  isAbortError,
  resolvePoolSize,
  type EngineLine,
  type EngineScore,
} from '../engine';
import { createBrowserStorage, createMemoryStorage } from '../storage';
import {
  classifyByExpectedPointsLoss,
  classifyMove,
  moveAccuracy,
  runGameReview,
  sideAccuracy,
  type AccuracyMove,
} from './index';

/** FENs reached by playing `sans` from `fen`, starting with `fen` itself. */
function positions(sans: string[], fen = STARTING_FEN): string[] {
  const chess = new Chess(fen);
  return [chess.fen(), ...sans.map((san) => (chess.move(san), chess.fen()))];
}

/** One fake engine per pool worker, all answering from the same script. */
function enginePool(script: Record<string, EngineLine[]>, manual = false) {
  const engines: FakeEngineAdapter[] = [];
  const engineFactory = () => {
    const engine = new FakeEngineAdapter({
      positions: script,
      fallback: [fakeLine(1, { cp: 20 }, ['a2a3'])],
      manual,
    });
    engines.push(engine);
    return engine;
  };
  return { engines, engineFactory };
}

describe('Move Classification', () => {
  it.each([
    { loss: 0.02, expected: 'Best' },
    { loss: 0.0201, expected: 'Good' },
    { loss: 0.05, expected: 'Good' },
    { loss: 0.0501, expected: 'Inaccuracy' },
    { loss: 0.1, expected: 'Inaccuracy' },
    { loss: 0.1001, expected: 'Mistake' },
    { loss: 0.2, expected: 'Mistake' },
    { loss: 0.2001, expected: 'Blunder' },
  ])('classifies an expected-points loss of $loss as $expected', ({ loss, expected }) => {
    expect(classifyByExpectedPointsLoss(loss)).toBe(expected);
  });

  // White Qh6 leaves the queen to gxh6 with no recapture.
  const QUEEN_SAC = { fenBefore: '6k1/6pp/8/8/8/8/3Q2PP/6K1 w - - 0 1', uci: 'd2h6' };
  const queenSacAfter = new Chess(QUEEN_SAC.fenBefore);
  queenSacAfter.move('Qh6');
  // Black's Bxd5 removed White's knight; exd5 recaptures while the rook on a4 still hangs to Nb6.
  const RECAPTURE_BEFORE = '6k1/8/1n6/3b4/R3P3/8/8/6K1 w - - 0 2';
  const recaptureAfter = new Chess(RECAPTURE_BEFORE);
  recaptureAfter.move('exd5');

  it.each([
    {
      name: 'a near-best queen sacrifice that keeps a winning eval is Brilliant',
      ply: { ...QUEEN_SAC, fenAfter: queenSacAfter.fen(), bestUci: 'd2h6' },
      cp: 400,
      previous: undefined,
      expected: 'Brilliant',
    },
    {
      // The queen on h6 already hangs to gxh6; the quiet h3 does not offer it.
      name: 'a quiet move that leaves an already-hanging queen en prise is only Best',
      ply: {
        fenBefore: '6k1/6pp/7Q/8/8/8/6PP/6K1 w - - 0 1',
        uci: 'h2h3',
        fenAfter: '6k1/6pp/7Q/8/8/7P/6P1/6K1 b - - 0 1',
        bestUci: 'h2h3',
      },
      cp: 400,
      previous: undefined,
      expected: 'Best',
    },
    {
      name: 'the same sacrifice in an already lost position is only Best',
      ply: { ...QUEEN_SAC, fenAfter: queenSacAfter.fen(), bestUci: 'd2h6' },
      cp: -900,
      previous: undefined,
      expected: 'Best',
    },
    {
      name: 'a recapture on the square the opponent just captured on is never Brilliant',
      ply: {
        fenBefore: RECAPTURE_BEFORE,
        uci: 'e4d5',
        fenAfter: recaptureAfter.fen(),
        bestUci: 'e4d5',
      },
      cp: 0,
      previous: {
        fenBefore: '6k1/5b2/1n6/3N4/R3P3/8/8/6K1 b - - 0 1',
        uci: 'f7d5',
        classification: 'Best' as const,
      },
      expected: 'Best',
    },
  ])('$name', ({ ply, cp, previous, expected }) => {
    const score = { type: 'cp' as const, value: cp };
    const result = classifyMove(
      { ...ply, bestScore: score, scoreAfter: score },
      { isBook: false, previous },
    );
    expect(result.classification).toBe(expected);
  });

  const [, afterE4, afterE5, afterNf3] = positions(['e4', 'e5', 'Nf3']) as [
    string,
    string,
    string,
    string,
  ];
  const cp = (value: number): EngineScore => ({ type: 'cp', value });
  const mate = (value: number): EngineScore => ({ type: 'mate', value });

  function classifyReply(
    bestScore: EngineScore,
    scoreAfter: EngineScore,
    previous?: 'Inaccuracy' | 'Mistake' | 'Blunder',
  ) {
    return classifyMove(
      { fenBefore: afterE5, fenAfter: afterNf3, uci: 'g1f3', bestScore, scoreAfter },
      {
        isBook: false,
        previous: previous && { fenBefore: afterE4, uci: 'e7e5', classification: previous },
      },
    );
  }

  it.each([
    { previous: 'Mistake', before: 120, after: 0, expected: 'Miss' },
    { previous: 'Mistake', before: 500, after: 50, expected: 'Miss' },
    { previous: 'Inaccuracy', before: 500, after: 50, expected: 'Blunder' },
    // About 0.48 → 0.34 expected points, a Mistake-sized loss.
    { previous: 'Blunder', before: -22, after: -180, expected: 'Mistake' },
    // About 0.60 → 0.30 expected points, a Blunder-sized loss.
    { previous: 'Mistake', before: 110, after: -230, expected: 'Blunder' },
  ] as const)(
    'classifies $before to $after cp after an opponent $previous as $expected',
    ({ previous, before, after, expected }) => {
      expect(classifyReply(cp(before), cp(after), previous).classification).toBe(expected);
    },
  );

  it.each([
    { name: 'already behind in a non-mating position', before: cp(-900) },
    { name: 'winning with a forced mate', before: mate(2) },
  ])('classifies allowing an opponent forced mate as Blunder when $name', ({ before }) => {
    const result = classifyReply(before, mate(-3), 'Blunder');
    expect(result.classification).toBe('Blunder');
    expect(result.allowedForcedMate).toBe(true);
    expect(moveAccuracy(result.expectedPointsLoss, result)).toBe(0);
  });

  it.each([
    { after: 298, previous: 'Blunder' as const, expected: 'Blunder' },
    { after: 299, previous: undefined, expected: 'Mistake' },
    { after: 900, previous: undefined, expected: 'Mistake' },
    { after: 900, previous: 'Mistake' as const, expected: 'Miss' },
  ])(
    'classifies dropping mate to +$after cp after $previous as $expected',
    ({ after, previous, expected }) => {
      const result = classifyReply(mate(2), cp(after), previous);
      expect(result.classification).toBe(expected);
      expect(moveAccuracy(result.expectedPointsLoss, result)).toBeGreaterThan(0);
    },
  );

  it('scores a missed forced mate into +400 cp as a Mistake with nonzero accuracy', () => {
    const result = classifyReply(mate(2), cp(400));
    const accuracy = moveAccuracy(result.expectedPointsLoss, result);

    expect(result.classification).toBe('Mistake');
    expect(accuracy).toBeGreaterThan(20);
    expect(accuracy).toBeLessThanOrEqual(45);
  });

  it('keeps a slower forced mate in the Best or Good band', () => {
    const { classification } = classifyReply(mate(2), mate(5), 'Mistake');
    expect(['Best', 'Good']).toContain(classification);
  });

  it.each([
    { before: 1400, after: 900, expected: 'Good' },
    { before: 900, after: 400, expected: 'Mistake' },
    { before: 900, after: 200, expected: 'Blunder' },
  ])('classifies +$before to +$after cp as $expected', ({ before, after, expected }) => {
    expect(classifyReply(cp(before), cp(after)).classification).toBe(expected);
  });
});

describe('Game Review accuracy', () => {
  it('excludes Book moves and the other side from accuracy aggregation', () => {
    const moves: AccuracyMove[] = [
      { classification: 'Book', expectedPointsLoss: 0.3, side: 'white' },
      { classification: 'Blunder', expectedPointsLoss: 0.35, side: 'white' },
      { classification: 'Book', expectedPointsLoss: 0.3, side: 'black' },
    ];
    expect(sideAccuracy(moves, 'white')).toBeLessThan(30);
    expect(sideAccuracy(moves, 'black')).toBe(100);
  });

  it('gives full move accuracy at the Best boundary even with a large centipawn loss or error label', () => {
    expect.soft(moveAccuracy(0.02, { cpLoss: 500 })).toBe(100);
    expect(moveAccuracy(0.02, { classification: 'Inaccuracy' })).toBe(100);
  });

  it('decays smoothly across error bands without classification caps', () => {
    const inaccuracy = moveAccuracy(0.075, { classification: 'Inaccuracy' });
    const mistake = moveAccuracy(0.15, { classification: 'Mistake' });
    const blunder = moveAccuracy(0.25, { classification: 'Blunder' });

    expect.soft(inaccuracy).toBeGreaterThan(65);
    expect.soft(inaccuracy).toBeLessThanOrEqual(75);
    expect.soft(mistake).toBeGreaterThan(35);
    expect.soft(mistake).toBeLessThanOrEqual(48);
    expect.soft(blunder).toBeGreaterThan(10);
    expect(blunder).toBeLessThanOrEqual(25);
  });

  const best = { classification: 'Best', expectedPointsLoss: 0, side: 'white' } as const;
  const inaccuracies = {
    ...best,
    classification: 'Inaccuracy',
    expectedPointsLoss: 0.075,
    cpLoss: 70,
  } as const;
  const mistakes = {
    ...best,
    classification: 'Mistake',
    expectedPointsLoss: 0.15,
    cpLoss: 150,
  } as const;
  const blunders = {
    ...best,
    classification: 'Blunder',
    expectedPointsLoss: 0.35,
    cpLoss: 400,
  } as const;
  const hangingMate = {
    ...best,
    classification: 'Blunder',
    expectedPointsLoss: 0.5,
    cpLoss: 1000,
    allowedForcedMate: true,
  } as const;

  it.each([
    {
      name: 'near-perfect play',
      bestCount: 29,
      errors: [{ ...best, classification: 'Brilliant' }],
      min: 97,
      max: 100,
    },
    {
      name: 'clean amateur play',
      bestCount: 25,
      errors: [inaccuracies, mistakes, inaccuracies, mistakes, inaccuracies],
      min: 82,
      max: 88,
    },
    {
      name: 'a mixed club game',
      bestCount: 23,
      errors: [inaccuracies, blunders, mistakes, inaccuracies, blunders, mistakes, inaccuracies],
      min: 65,
      max: 74,
    },
    {
      name: 'a realistic blunder-fest',
      bestCount: 21,
      errors: [
        inaccuracies,
        blunders,
        mistakes,
        blunders,
        inaccuracies,
        blunders,
        mistakes,
        blunders,
        inaccuracies,
      ],
      min: 48,
      max: 58,
    },
    {
      name: 'four major blunders',
      bestCount: 26,
      errors: [blunders, blunders, blunders, blunders],
      min: 48,
      max: 63,
    },
    {
      name: 'a short game with one hanging mate',
      bestCount: 9,
      errors: [hangingMate],
      min: 62,
      max: 72,
    },
  ] as const)('scores $name between $min% and $max%', ({ bestCount, errors, min, max }) => {
    // Spread errors through the game so the benchmark includes the surrounding quiet positions.
    const moves = Array.from({ length: bestCount }, () => best as AccuracyMove);
    errors.forEach((error, index) => {
      moves.splice(Math.floor(((index + 1) * bestCount) / (errors.length + 1)) + index, 0, error);
    });
    const accuracy = sideAccuracy(moves, 'white');
    expect(accuracy).toBeGreaterThanOrEqual(min);
    expect(accuracy).toBeLessThanOrEqual(max);
  });
});

describe('Game Review', () => {
  it('marks ECO theory (including transpositions) as Book until the first deviation', async () => {
    const sans = ['Nf3', 'd5', 'd4', 'Nf6', 'Bf4', 'c5', 'h4'];
    const { engineFactory } = enginePool({});

    const record = await runGameReview(`1. Nf3 d5 2. d4 Nf6 3. Bf4 c5 4. h4 *`, { engineFactory });

    expect(record.moves.map((m) => m.classification)).toEqual([
      'Book',
      'Book',
      'Book',
      'Book',
      'Book',
      'Book',
      'Best',
    ]);
    expect(record.moves.map((m) => m.san)).toEqual(sans);
    expect(record.opening).toBe('D02 London System');
  });

  it('classifies and penalizes a hanging mate and the unpunished reply', async () => {
    const sans = ['e4', 'e5', 'Qh5', 'Nc6', 'Bc4', 'Nf6', 'Qf3'];
    const fens = positions(sans);
    const at = (i: number, line: EngineLine): [string, EngineLine[]] => [fens[i] as string, [line]];
    const { engineFactory } = enginePool(
      Object.fromEntries([
        at(0, fakeLine(1, { cp: 30 }, ['e2e4'])),
        at(1, fakeLine(1, { cp: 30 }, ['e7e5'])),
        at(2, fakeLine(1, { cp: 30 }, ['g1f3'])),
        at(3, fakeLine(1, { cp: 5 }, ['b8c6'])),
        at(4, fakeLine(1, { cp: 0 }, ['f1c4'])),
        at(5, fakeLine(1, { cp: 0 }, ['g7g6'])),
        // 3...Nf6?? allows Qxf7#.
        at(6, fakeLine(1, { mate: 1 }, ['h5f7'])),
        at(7, fakeLine(1, { cp: 900 }, ['g7g6'])),
      ]),
    );

    const record = await runGameReview(
      `1. ${sans.slice(0, 2).join(' ')} 2. Qh5 Nc6 3. Bc4 Nf6 4. Qf3 *`,
      {
        engineFactory,
      },
    );

    expect
      .soft(record.moves.map((m) => m.classification))
      .toEqual(['Book', 'Book', 'Good', 'Best', 'Best', 'Blunder', 'Miss']);
    expect(record.moves[5]).toMatchObject({ mateIn: 1, bestMoveSan: 'g6' });
    expect(record.blackAccuracy).toBeGreaterThanOrEqual(19);
    expect(record.blackAccuracy).toBeLessThanOrEqual(46);
  });

  it('spreads plies over a bounded pool, reports progress, and saves the review for reload', async () => {
    const storage = createMemoryStorage();
    const { engines, engineFactory } = enginePool({});
    const progress: number[] = [];

    const record = await runGameReview(
      '[White "Ann"]\n[Black "Ben"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 *',
      {
        engineFactory,
        poolSize: 2,
        storage,
        id: 'r1',
        onProgress: (p) => progress.push(p.completedPlies),
      },
    );

    expect(engines).toHaveLength(2);
    expect(engines.every((e) => e.calls.length > 0)).toBe(true);
    expect(engines.flatMap((e) => e.calls.map((c) => c.fen)).sort()).toEqual(
      positions(['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6']).sort(),
    );
    expect(engines.every((e) => e.disposed)).toBe(true);
    expect(progress[0]).toBe(0);
    expect(progress.at(-1)).toBe(6);
    expect(progress).toEqual([...progress].sort((a, b) => a - b));
    expect(record.title).toBe('Ann vs Ben');
    expect(await storage.getGameReview('r1')).toEqual(record);
  });

  it('returns the computed Game Review when saving it fails', async () => {
    const storage = createMemoryStorage();
    storage.saveGameReview = () => Promise.reject(new Error('QuotaExceededError'));
    const { engineFactory } = enginePool({});
    const saveErrors: unknown[] = [];

    const record = await runGameReview('1. e4 e5 *', {
      engineFactory,
      storage,
      onSaveError: (error) => saveErrors.push(error),
    });

    expect(record.moves.map((m) => m.san)).toEqual(['e4', 'e5']);
    expect(saveErrors).toHaveLength(1);
  });

  it('leaves the saved Game Reviews untouched when cancelled during persistence', async () => {
    const storage = createBrowserStorage({ dbName: `magnum-review-abort-${crypto.randomUUID()}` });
    const { engineFactory } = enginePool({});
    const controller = new AbortController();

    const put = IDBObjectStore.prototype.put;
    const pendingWrite = vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementationOnce(function (
      this: IDBObjectStore,
      value: unknown,
    ) {
      const request = put.call(this, value);
      // The write request finished, but its transaction has not committed.
      request.addEventListener('success', () => controller.abort());
      return request;
    });
    try {
      const [outcome] = await Promise.allSettled([
        runGameReview('1. e4 e5 *', {
          engineFactory,
          storage,
          signal: controller.signal,
          id: 'cancelled-review',
        }),
      ]);

      expect(controller.signal.aborted).toBe(true);
      expect((await storage.listGameReviews()).map(({ id }) => id)).toEqual([]);
      expect(outcome).toMatchObject({ status: 'rejected', reason: { name: 'AbortError' } });
    } finally {
      pendingWrite.mockRestore();
    }
  });

  it('cancels without leaking workers or saving a partial review', async () => {
    const storage = createMemoryStorage();
    const { engines, engineFactory } = enginePool({}, true);
    const controller = new AbortController();

    const review = runGameReview('1. e4 e5 2. Nf3 Nc6 *', {
      engineFactory,
      poolSize: 4,
      storage,
      signal: controller.signal,
    });
    await Promise.resolve();
    expect(engines.filter((e) => e.isSearching)).toHaveLength(4);

    controller.abort();

    await expect(review).rejects.toSatisfy(isAbortError);
    expect(engines.every((e) => e.disposed && !e.isSearching)).toBe(true);
    expect(await storage.listGameReviews()).toEqual([]);
  });

  it.each([
    { cores: undefined, size: 2 },
    { cores: 1, size: 2 },
    { cores: 3, size: 3 },
    { cores: 16, size: 4 },
  ])('sizes the worker pool to $size for $cores cores', ({ cores, size }) => {
    expect(resolvePoolSize(cores)).toBe(size);
  });
});

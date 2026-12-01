import { describe, expect, it, vi } from 'vitest';
import { FakeEngineAdapter, fakeLine } from './FakeEngineAdapter';
import { formatScore, whiteBarPercent } from './score';
import { StockfishWorkerAdapter, type UciWorker } from './StockfishWorkerAdapter';
import { EngineCrashedError, EngineDisposedError, type EngineLine } from './types';
import { parseBestMove, parseUciInfo } from './uci';
import { EngineWorkerPool } from './workerPool';

describe('UCI output parsing', () => {
  it.each([
    {
      name: 'centipawns with White to move stay as reported',
      line: 'info depth 18 seldepth 24 multipv 2 score cp 35 nodes 1200 nps 900 pv e2e4 e7e5 g1f3',
      side: 'w' as const,
      expected: {
        multipv: 2,
        depth: 18,
        seldepth: 24,
        nodes: 1200,
        score: { type: 'cp', value: 35 },
        pv: ['e2e4', 'e7e5', 'g1f3'],
      },
    },
    {
      name: 'centipawns with Black to move flip to White perspective',
      line: 'info depth 12 multipv 1 score cp 35 pv e7e5',
      side: 'b' as const,
      expected: { multipv: 1, depth: 12, score: { type: 'cp', value: -35 }, pv: ['e7e5'] },
    },
    {
      name: 'mate for Black to move becomes Black mates',
      line: 'info depth 30 multipv 1 score mate 3 pv d8h4',
      side: 'b' as const,
      expected: { multipv: 1, depth: 30, score: { type: 'mate', value: -3 }, pv: ['d8h4'] },
    },
    {
      name: 'checkmated position (mate 0, no PV)',
      line: 'info depth 0 score mate 0',
      side: 'w' as const,
      expected: { multipv: 1, depth: 0, score: { type: 'mate', value: 0 }, pv: [] },
    },
    {
      name: 'aspiration bound is ignored',
      line: 'info depth 20 multipv 1 score cp 40 lowerbound pv e2e4',
      side: 'w' as const,
      expected: null,
    },
    {
      name: 'currmove progress is ignored',
      line: 'info depth 20 currmove e2e4 currmovenumber 1',
      side: 'w' as const,
      expected: null,
    },
    {
      name: 'info string is ignored',
      line: 'info string NNUE evaluation using nn.nnue',
      side: 'w' as const,
      expected: null,
    },
  ])('$name', ({ line, side, expected }) => {
    expect(parseUciInfo(line, side)).toEqual(expected);
  });

  it.each([
    { line: 'bestmove e2e4 ponder e7e5', expected: { bestMove: 'e2e4', ponder: 'e7e5' } },
    { line: 'bestmove (none)', expected: { bestMove: null, ponder: null } },
  ])('parses "$line"', ({ line, expected }) => {
    expect(parseBestMove(line)).toEqual(expected);
  });
});

describe('Evaluation Bar score conversion', () => {
  it.each([
    { score: { type: 'cp', value: 0 } as const, side: 'w' as const, percent: 50, label: '0.00' },
    {
      score: { type: 'cp', value: 35 } as const,
      side: 'b' as const,
      percent: 53.2,
      label: '+0.35',
    },
    {
      score: { type: 'cp', value: -250 } as const,
      side: 'w' as const,
      percent: 28.5,
      label: '-2.50',
    },
    { score: { type: 'mate', value: 3 } as const, side: 'w' as const, percent: 100, label: 'M3' },
    { score: { type: 'mate', value: -2 } as const, side: 'w' as const, percent: 0, label: '-M2' },
    { score: { type: 'mate', value: 0 } as const, side: 'w' as const, percent: 0, label: '0-1' },
    { score: { type: 'mate', value: 0 } as const, side: 'b' as const, percent: 100, label: '1-0' },
  ])('$score.type $score.value ($side to move) → $label', ({ score, side, percent, label }) => {
    expect(whiteBarPercent(score, side)).toBeCloseTo(percent, 1);
    expect(formatScore(score, side)).toBe(label);
  });
});

class ScriptedWorker implements UciWorker {
  sent: string[] = [];
  terminated = false;
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;

  postMessage(message: string): void {
    this.sent.push(message);
    // Answer the handshake immediately, like Stockfish does.
    if (message === 'uci') queueMicrotask(() => this.emit('uciok'));
    if (message === 'isready') queueMicrotask(() => this.emit('readyok'));
  }

  terminate(): void {
    this.terminated = true;
  }

  emit(line: string): void {
    this.onmessage?.({ data: line } as MessageEvent);
  }
}

const flush = () => new Promise<void>((resolve) => setTimeout(resolve, 0));
const AFTER_E4 = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPPPPPP/RNBQKBNR b KQkq - 0 1';
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

function createAdapter() {
  const workers: ScriptedWorker[] = [];
  const adapter = new StockfishWorkerAdapter({
    createWorker: () => {
      const worker = new ScriptedWorker();
      workers.push(worker);
      return worker;
    },
  });
  return { adapter, workers };
}

describe('StockfishWorkerAdapter', () => {
  it('finalizes MultiPV with a deeper line ahead of a stale rank-one line', async () => {
    vi.useFakeTimers();
    const { adapter, workers } = createAdapter();
    try {
      const search = adapter.analyze(START, { multiPv: 2 });
      await vi.advanceTimersByTimeAsync(0);
      const worker = workers[0]!;
      worker.emit('info depth 10 multipv 1 score cp 80 pv e2e4');
      worker.emit('info depth 11 multipv 2 score cp 25 pv d2d4');
      worker.emit('bestmove d2d4');

      expect((await search)[0]).toMatchObject({ depth: 11, pv: ['d2d4'] });
    } finally {
      adapter.dispose();
      vi.useRealTimers();
    }
  });

  it('lists a first move once when a deeper rank overtakes its stale rank', async () => {
    const { adapter, workers } = createAdapter();
    const search = adapter.analyze(START, { multiPv: 2 });
    await flush();
    const worker = workers[0]!;
    worker.emit('info depth 10 multipv 1 score cp 40 pv e2e4');
    worker.emit('info depth 10 multipv 2 score cp 30 pv d2d4');
    worker.emit('info depth 11 multipv 1 score cp 45 pv d2d4');
    worker.emit('bestmove d2d4');

    await expect(search).resolves.toEqual([
      { multipv: 1, depth: 11, score: { type: 'cp', value: 45 }, pv: ['d2d4'] },
    ]);
    adapter.dispose();
  });

  it('supersedes a running search: stops it, resolves it with its lines, and starts the next only after bestmove', async () => {
    const { adapter, workers } = createAdapter();
    const firstUpdates: EngineLine[][] = [];
    const first = adapter.analyze(START, {
      depth: 20,
      multiPv: 2,
      onUpdate: (l) => firstUpdates.push(l),
    });
    await flush();
    const worker = workers[0]!;
    expect(worker.sent).toEqual([
      'uci',
      'setoption name MultiPV value 2',
      `position fen ${START}`,
      'isready',
      'go depth 20',
    ]);

    worker.emit('info depth 10 multipv 1 score cp 30 pv e2e4 e7e5');
    const second = adapter.analyze(AFTER_E4, { depth: 15 });
    expect(worker.sent.at(-1)).toBe('stop');

    // Output still in flight from the old search must not reach the new one.
    worker.emit('info depth 11 multipv 1 score cp 31 pv d2d4');
    expect(worker.sent).not.toContain(`position fen ${AFTER_E4}`);
    worker.emit('bestmove d2d4');

    await expect(first).resolves.toEqual([
      { multipv: 1, depth: 11, score: { type: 'cp', value: 31 }, pv: ['d2d4'] },
    ]);
    expect(firstUpdates).toHaveLength(1);

    await flush();
    expect(worker.sent.slice(-4)).toEqual([
      'setoption name MultiPV value 1',
      `position fen ${AFTER_E4}`,
      'isready',
      'go depth 15',
    ]);
    worker.emit('info depth 15 multipv 1 score cp 25 pv e7e5');
    worker.emit('bestmove e7e5');
    await expect(second).resolves.toEqual([
      { multipv: 1, depth: 15, score: { type: 'cp', value: -25 }, pv: ['e7e5'] },
    ]);
  });

  it('disposes by terminating the worker, settling the running search, and rejecting later searches', async () => {
    const { adapter, workers } = createAdapter();
    const running = adapter.analyze(START, { depth: 20 });
    await flush();
    workers[0]!.emit('info depth 5 multipv 1 score cp 20 pv e2e4');

    adapter.dispose();

    expect(workers[0]!.terminated).toBe(true);
    await expect(running).resolves.toHaveLength(1);
    await expect(adapter.analyze(START)).rejects.toBeInstanceOf(EngineDisposedError);
  });

  it('rejects the running search when the worker crashes and starts a fresh worker for the next search', async () => {
    const { adapter, workers } = createAdapter();
    const running = adapter.analyze(START, { depth: 20 });
    await flush();
    workers[0]!.onerror?.(new Event('error'));

    await expect(running).rejects.toBeInstanceOf(EngineCrashedError);
    expect(workers[0]!.terminated).toBe(true);

    void adapter.analyze(START, { depth: 20 });
    await flush();
    expect(workers).toHaveLength(2);
    expect(workers[1]!.sent.at(-1)).toBe('go depth 20');
  });
});

describe('StockfishWorkerAdapter startup', () => {
  it('settles the active and queued searches when the worker factory throws synchronously', async () => {
    vi.useFakeTimers();
    const failure = new Error('Worker creation blocked by CSP');
    let queued: Promise<PromiseSettledResult<EngineLine[]>[]> | undefined;
    const adapter = new StockfishWorkerAdapter({
      createWorker: () => {
        // Queue a second search while the first is inside the synchronous factory.
        queued ??= Promise.allSettled([adapter.analyze(AFTER_E4)]);
        throw failure;
      },
    });
    try {
      const active = Promise.allSettled([adapter.analyze(START)]);
      const outcomes = active.then(async (first) => [...first, ...((await queued) ?? [])]);
      const deadline = new Promise((resolve) => {
        setTimeout(() => resolve('searches still pending after startup deadline'), 10_000);
      });
      const settled = Promise.race([outcomes, deadline]);

      await vi.advanceTimersByTimeAsync(10_000);
      expect(await settled).toMatchObject([
        { status: 'rejected', reason: expect.any(Error) },
        expect.anything(),
      ]);
    } finally {
      adapter.dispose();
      vi.useRealTimers();
    }
  });

  it('rejects the search when the worker never finishes the UCI handshake', async () => {
    vi.useFakeTimers();
    try {
      const silent = new ScriptedWorker();
      silent.postMessage = (message) => void silent.sent.push(message);
      const adapter = new StockfishWorkerAdapter({
        createWorker: () => silent,
        startupTimeoutMs: 10_000,
      });
      const search = adapter.analyze(START, { depth: 10 });
      const settled = expect(search).rejects.toBeInstanceOf(EngineCrashedError);

      await vi.advanceTimersByTimeAsync(10_000);
      await settled;
      expect(silent.terminated).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('Stockfish worker pool', () => {
  it('retries a crashed position on a fresh worker and keeps the completed batch results', async () => {
    let crash!: (error: Error) => void;
    const interruptedSearch = new Promise<EngineLine[]>((_, reject) => {
      crash = reject;
    });
    const crashed = new FakeEngineAdapter();
    crashed.analyze = () => interruptedSearch;
    const healthy = new FakeEngineAdapter({
      positions: { [AFTER_E4]: [fakeLine(1, { cp: 20 }, ['e7e5'])] },
    });
    const initialWorkers = [crashed, healthy];
    const pool = new EngineWorkerPool({
      size: 2,
      engineFactory: () =>
        initialWorkers.shift() ??
        new FakeEngineAdapter({
          positions: { [START]: [fakeLine(1, { cp: 30 }, ['e2e4'])] },
        }),
    });
    try {
      const batch = pool.map(
        [START, AFTER_E4],
        async (engine, fen) => {
          const [line] = await engine.analyze(fen);
          return line?.pv[0];
        },
        { onItemDone: () => crash(new EngineCrashedError('Stockfish did not start')) },
      );

      await expect(batch).resolves.toEqual(['e2e4', 'e7e5']);
      expect(healthy.calls.map(({ fen }) => fen)).toEqual([AFTER_E4]);
    } finally {
      pool.dispose();
    }
  });
});

describe('FakeEngineAdapter', () => {
  it('returns scripted lines capped at multiPv through onUpdate and the result', async () => {
    const engine = new FakeEngineAdapter({
      positions: {
        [START]: [
          fakeLine(3, { cp: 10 }, ['c2c4']),
          fakeLine(1, { cp: 30 }, ['e2e4']),
          fakeLine(2, { cp: 20 }, ['d2d4']),
        ],
      },
    });
    const updates: EngineLine[][] = [];

    const lines = await engine.analyze(START, { multiPv: 2, onUpdate: (l) => updates.push(l) });

    expect(lines.map((l) => l.pv[0])).toEqual(['e2e4', 'd2d4']);
    expect(updates).toEqual([lines]);
    expect(engine.calls).toEqual([
      { fen: START, options: expect.objectContaining({ multiPv: 2 }) },
    ]);
  });

  it('in manual mode resolves a superseded search with its own lines', async () => {
    const engine = new FakeEngineAdapter({
      manual: true,
      fallback: [fakeLine(1, { cp: 0 }, ['g1f3'])],
    });
    engine.setPosition(AFTER_E4, [fakeLine(1, { mate: -1 }, ['d8h4'])]);

    const first = engine.analyze(START);
    const second = engine.analyze(AFTER_E4);

    await expect(first).resolves.toEqual([fakeLine(1, { cp: 0 }, ['g1f3'])]);
    expect(engine.isSearching).toBe(true);
    engine.finish();
    await expect(second).resolves.toEqual([fakeLine(1, { mate: -1 }, ['d8h4'])]);
  });
});

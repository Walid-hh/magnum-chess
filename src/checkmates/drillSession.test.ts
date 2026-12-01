import { describe, expect, it } from 'vitest';
import { EngineCrashedError, type EngineAdapter } from '../engine';
import {
  applyCheckmateDrillDefenderMove,
  checkmateCatalog,
  chooseFallbackDefenderMove,
  chooseFallbackHintMove,
  createCheckmateDrillSession,
  getCheckmateDrillHint,
  nextCheckmateDrillExercise,
  queryLiveDrillBestMove,
  requestCheckmateDrillHint,
  restartCheckmateDrillExercise,
  submitCheckmateDrillMove,
} from '.';

const TWO_MATES = '6k1/5ppp/8/8/8/8/8/RR5K w - - 0 1';
const OPERA_MATE_IN_TWO = '4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR4 w k - 0 16';
const AFTER_NXB8 = '1n2kb1r/p4ppp/4q3/4p1B1/4P3/8/PPP2PPP/2KR4 w k - 0 17';
const LIVE_QUEEN_START = 'k7/8/2K5/2Q5/8/8/8/8 w - - 0 1';
const LIVE_CONCEPT = 'Use your king to guard the queen.';

function fixturePattern() {
  const pattern = checkmateCatalog.get('back-rank-mate')!;
  const exercise = pattern.drill[0]!;
  return {
    ...pattern,
    drill: [
      { ...exercise, id: 'two-rooks', startFen: TWO_MATES, solution: ['Ra8#'] },
      {
        ...exercise,
        id: 'opera-finish',
        startFen: OPERA_MATE_IN_TWO,
        solution: ['Qb8+', 'Nxb8', 'Rd8#'],
      },
    ],
  };
}

describe('Checkmate Pattern Drill Mode', () => {
  it('advances the Hint Ladder one tier at a time and caps it at Move', () => {
    let session = createCheckmateDrillSession(checkmateCatalog.get('back-rank-mate')!);

    for (const hintTier of [1, 2, 3, 3]) {
      session = requestCheckmateDrillHint(session);
      expect(session.hintTier).toBe(hintTier);
    }
  });

  it('updates the Hint Ladder Concept for each player move of a mate-in-three', () => {
    const pattern = checkmateCatalog.get('back-rank-mate')!;
    const first = requestCheckmateDrillHint(createCheckmateDrillSession(pattern, 2));
    const second = requestCheckmateDrillHint(
      submitCheckmateDrillMove(first, { from: 'd1', to: 'd8' }).session,
    );
    const final = requestCheckmateDrillHint(
      submitCheckmateDrillMove(second, { from: 'e2', to: 'e8' }).session,
    );

    const firstConcept = getCheckmateDrillHint(first).concept;
    const secondConcept = getCheckmateDrillHint(second).concept;
    const finalConcept = getCheckmateDrillHint(final).concept;
    expect(secondConcept).toMatch(/forcing.*king escape/i);
    expect(secondConcept).not.toBe(firstConcept);
    expect(finalConcept).toMatch(/deliver checkmate/i);
    expect(finalConcept).not.toBe(firstConcept);
  });

  it('plays the authored opponent reply before returning control to the player', () => {
    const start = createCheckmateDrillSession(fixturePattern(), 1);
    const result = submitCheckmateDrillMove(start, { from: 'b3', to: 'b8' });

    expect(result.outcome).toBe('correct');
    expect(result.opponentReply).toBeDefined();
    expect(result.session).toMatchObject({ fen: AFTER_NXB8, ply: 2, status: 'playing' });
  });

  it('accepts a mating rook underpromotion after rejecting a non-mating bishop promotion', () => {
    const pattern = fixturePattern();
    const startFen = '7k/4P1pp/8/8/8/8/8/K7 w - - 0 1';
    const start = createCheckmateDrillSession({
      ...pattern,
      drill: [
        { ...pattern.drill[0]!, id: 'promotion-mate', startFen, solution: ['e8=Q#'] },
        pattern.drill[1]!,
      ],
    });
    const move = { from: 'e7', to: 'e8' } as const;
    const wrong = submitCheckmateDrillMove(start, { ...move, promotion: 'b' });

    expect(wrong.outcome).toBe('wrong');
    expect(wrong.session).toMatchObject({ fen: startFen, ply: 0, completedExerciseIds: [] });

    const result = submitCheckmateDrillMove(wrong.session, { ...move, promotion: 'r' });
    expect(result.outcome).toBe('exercise-complete');
    expect(result.session).toMatchObject({
      fen: '4R2k/6pp/8/8/8/8/8/K7 b - - 0 1',
      completedExerciseIds: ['promotion-mate'],
    });
  });

  it('rejects a legal non-mating move without advancing or blocking an immediate retry', () => {
    const start = createCheckmateDrillSession(fixturePattern());
    const wrong = submitCheckmateDrillMove(start, { from: 'a1', to: 'a7' });

    expect(wrong).toMatchObject({ outcome: 'wrong', soundKind: 'error' });
    expect(wrong.session).toMatchObject({
      fen: TWO_MATES,
      ply: 0,
      status: 'playing',
      wrongAttempts: 1,
      completedExerciseIds: [],
    });
    expect(submitCheckmateDrillMove(wrong.session, { from: 'a1', to: 'a8' }).outcome).toBe(
      'exercise-complete',
    );
  });

  it('starts the next exercise and completes the pattern only after both exercises are solved', () => {
    const first = createCheckmateDrillSession(fixturePattern());
    const solved = submitCheckmateDrillMove(first, { from: 'a1', to: 'a8' }).session;
    expect(solved.status).toBe('exercise-complete');

    const next = nextCheckmateDrillExercise(solved);
    expect(next).toMatchObject({ exerciseIndex: 1, status: 'playing', fen: OPERA_MATE_IN_TWO });
    const replied = submitCheckmateDrillMove(next, { from: 'b3', to: 'b8' }).session;
    const done = submitCheckmateDrillMove(replied, { from: 'd1', to: 'd8' });
    expect(done.outcome).toBe('pattern-complete');
    expect(done.session).toMatchObject({
      status: 'pattern-complete',
      completedExerciseIds: ['two-rooks', 'opera-finish'],
    });
  });

  it('counts saved exercises toward pattern completion when the remaining exercise is solved', () => {
    const start = createCheckmateDrillSession(fixturePattern(), 1, ['two-rooks']);
    const replied = submitCheckmateDrillMove(start, { from: 'b3', to: 'b8' }).session;
    const done = submitCheckmateDrillMove(replied, { from: 'd1', to: 'd8' });

    expect(done.outcome).toBe('pattern-complete');
    expect(done.session.completedExerciseIds).toEqual(['two-rooks', 'opera-finish']);
  });
});

function startLiveDrill(startFen: string, completedExerciseIds: readonly string[] = []) {
  const pattern = fixturePattern();
  return createCheckmateDrillSession(
    {
      ...pattern,
      drill: [
        {
          id: 'live-finish',
          title: 'Finish the endgame',
          instructions: 'Checkmate the defending king.',
          mode: 'live',
          startFen,
          side: 'white',
          conceptHint: LIVE_CONCEPT,
        },
        pattern.drill[0]!,
      ],
    } as unknown as Parameters<typeof createCheckmateDrillSession>[0],
    0,
    completedExerciseIds,
  );
}

describe('Live Drill Mode', () => {
  it('fails the live exercise when the defender delivers checkmate', () => {
    const start = startLiveDrill('8/8/8/8/8/5kq1/8/Q6K w - - 0 1');
    const { session } = submitCheckmateDrillMove(start, { from: 'a1', to: 'b1' });

    expect(applyCheckmateDrillDefenderMove(session, 'Qg2#').session.status).toBe('failed');
  });

  it('uses the fallback mating move when the engine search rejects', async () => {
    const engine: EngineAdapter = {
      analyze: async () => {
        throw new EngineCrashedError('Worker crashed');
      },
      stop() {},
      dispose() {},
    };

    await expect(queryLiveDrillBestMove(engine, 'k7/2Q5/2K5/8/8/8/8/8 w - - 0 1')).resolves.toBe(
      'c7b7',
    );
  });

  it('rejects an engine hint that would repeat a position for the third time', async () => {
    const fen = 'k7/8/8/2K5/2Q5/8/8/8 w - - 0 1';
    const afterKb6 = 'k7/8/1K6/8/2Q5/8/8/8 b - -';
    const engine: EngineAdapter = {
      analyze: async () => [
        { multipv: 1, depth: 11, score: { type: 'mate', value: 3 }, pv: ['c5b6'] },
      ],
      stop() {},
      dispose() {},
    };

    await expect(
      queryLiveDrillBestMove(engine, fen, {
        role: 'hint',
        positionCounts: { [afterKb6]: 2 },
      }),
    ).resolves.toBe('c4b5');
  });

  it.each([
    {
      rule: 'avoids an immediate mate',
      fen: '1k6/8/2K5/2Q5/8/8/8/8 b - - 0 1',
      move: 'b8a8',
    },
    {
      rule: 'captures a hanging rook safely',
      fen: '8/8/8/k7/R7/8/8/7K b - - 0 1',
      move: 'a5a4',
    },
    {
      rule: 'moves the king toward the center',
      fen: '7k/8/8/8/8/8/R7/K7 b - - 0 1',
      move: 'h8g7',
    },
  ])('fallback defender $rule', ({ fen, move }) => {
    expect(chooseFallbackDefenderMove(fen)).toBe(move);
  });

  it('chooses a safe fallback hint over a move that would repeat a position for the third time', () => {
    const fen = 'k7/8/8/2K5/2Q5/8/8/8 w - - 0 1';
    const afterKb6 = 'k7/8/1K6/8/2Q5/8/8/8 b - -';

    expect(chooseFallbackHintMove(fen, { [afterKb6]: 1 })).toBe('c5b6');
    expect(chooseFallbackHintMove(fen, { [afterKb6]: 2 })).toBe('c4b5');
  });

  it('accepts Qd5 and clears the hint while awaiting a defender reply', () => {
    const start = requestCheckmateDrillHint(startLiveDrill(LIVE_QUEEN_START));
    const result = submitCheckmateDrillMove(start, { from: 'c5', to: 'd5' });

    expect(result.session).toMatchObject({
      status: 'thinking',
      fen: 'k7/8/2K5/3Q4/8/8/8/8 b - - 1 1',
      hintTier: 0,
    });
  });

  it.each([
    {
      prior: [],
      status: 'exercise-complete',
      completed: ['live-finish'],
    },
    {
      prior: ['two-rooks'],
      status: 'pattern-complete',
      completed: ['two-rooks', 'live-finish'],
    },
  ])('records immediate live checkmate as $status', ({ prior, status, completed }) => {
    const start = startLiveDrill('k7/2Q5/2K5/8/8/8/8/8 w - - 0 1', prior);
    const result = submitCheckmateDrillMove(start, { from: 'c7', to: 'b7' });

    expect(result.session.status).toBe(status);
    expect(result.session.completedExerciseIds).toHaveLength(completed.length);
    expect(result.session.completedExerciseIds).toEqual(expect.arrayContaining(completed));
  });

  it.each([
    {
      startFen: LIVE_QUEEN_START,
      move: { from: 'c5', to: 'b6' },
      reason: 'stalemate',
      feedback: /stalemate/i,
    },
    {
      startFen: 'k7/8/2K5/2Q5/8/8/8/8 w - - 99 1',
      move: { from: 'c5', to: 'd5' },
      reason: 'fifty-move-draw',
      feedback: /50.move|fifty.move/i,
    },
    {
      startFen: '7k/4P3/8/8/8/8/8/K7 w - - 0 1',
      move: { from: 'e7', to: 'e8', promotion: 'n' as const },
      reason: 'insufficient-material',
      feedback: /insufficient|enough material/i,
    },
  ])(
    'fails the live exercise with $reason when the player causes a draw',
    ({ startFen, move, reason, feedback }) => {
      const { session } = submitCheckmateDrillMove(startLiveDrill(startFen), move);

      expect(session).toMatchObject({
        status: 'failed',
        failureReason: reason,
        feedback: expect.stringMatching(feedback),
        completedExerciseIds: [],
      });
    },
  );

  it('restarts a failed live exercise at its original position and preserves prior completion', () => {
    const start = startLiveDrill(LIVE_QUEEN_START, ['two-rooks']);
    const { session } = submitCheckmateDrillMove(start, { from: 'c5', to: 'b6' });
    expect(session.status).toBe('failed');

    const restarted = restartCheckmateDrillExercise(session);
    expect(restarted).toMatchObject({
      status: 'playing',
      fen: LIVE_QUEEN_START,
      feedback: null,
      hintTier: 0,
      completedExerciseIds: ['two-rooks'],
    });
    expect(Reflect.get(restarted, 'failureReason') ?? null).toBeNull();
  });

  it('reveals the live concept at Tier 1 without a scripted solution', () => {
    const hinted = requestCheckmateDrillHint(startLiveDrill(LIVE_QUEEN_START));

    expect(getCheckmateDrillHint(hinted)).toMatchObject({
      tier: 1,
      concept: LIVE_CONCEPT,
      piece: null,
      move: null,
    });
  });
});

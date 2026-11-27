import { describe, expect, it } from 'vitest';
import {
  checkmateCatalog,
  createCheckmateDrillSession,
  getCheckmateDrillHint,
  nextCheckmateDrillExercise,
  requestCheckmateDrillHint,
  submitCheckmateDrillMove,
} from '.';

const TWO_MATES = '6k1/5ppp/8/8/8/8/8/RR5K w - - 0 1';
const OPERA_MATE_IN_TWO = '4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR4 w k - 0 16';
const AFTER_NXB8 = '1n2kb1r/p4ppp/4q3/4p1B1/4P3/8/PPP2PPP/2KR4 w k - 0 17';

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

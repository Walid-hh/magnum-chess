import { describe, expect, it } from 'vitest';
import { courseThumbnail, step } from './authoring';
import { italianGame } from './courses/white/italianGame';
import {
  createQuizSession,
  nextQuizQuestion,
  restartQuizSession,
  submitQuizAnswer,
} from './quizSession';

const developKnight = {
  id: 'develop-knight',
  lineId: 'open-game',
  ply: 3,
  prompt: 'Why play Nf3?',
  correctAnswer: 'Attack e5',
  distractors: ['Pin the c6 knight', 'Trade bishops', 'Prepare queenside castling'],
  explanation: 'The knight develops and attacks e5.',
};

const claimCentre = {
  id: 'claim-centre',
  lineId: 'queens-pawn',
  ply: 1,
  prompt: 'Why play d4?',
  correctAnswer: 'Claim central space',
  distractors: ['Pin the f6 knight', 'Trade queens', 'Attack h7'],
  explanation: 'The pawn occupies the centre and controls e5.',
};

const course = {
  ...italianGame,
  lines: [
    {
      id: 'open-game',
      name: 'Open Game',
      summary: '',
      moves: [
        step('e4', 'Claims the centre.'),
        step('e5', 'Mirrors.'),
        step('Nf3', 'Attacks e5.', 'f3e5:r'),
        step('Nc6', 'Defends e5.'),
      ],
    },
    {
      id: 'queens-pawn',
      name: 'Queen’s Pawn Game',
      summary: '',
      moves: [step('d4', 'Claims the centre.')],
    },
    {
      id: 'unquizzed-line',
      name: 'Unquizzed Line',
      summary: '',
      moves: [step('c4', 'Controls d5.')],
    },
  ],
  quiz: [developKnight, claimCentre],
};

const lowRng = () => 0;
const highRng = () => 0.999;

describe('courseThumbnail', () => {
  it('uses the final defining move for the board and numbers the caption by full move', () => {
    expect(courseThumbnail(['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5'])).toEqual({
      fen: 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4',
      lastMove: ['f8', 'c5'],
      caption: '1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5',
    });
  });

  it.each([
    { kind: 'empty', moves: [] },
    { kind: 'illegal', moves: ['e4', 'e5', 'Nf6'] },
  ])('rejects an $kind defining sequence', ({ moves }) => {
    expect(courseThumbnail.bind(null, moves)).toThrow();
  });
});

describe('Opening Move Quiz', () => {
  it('includes questions from both Lines in All Lines and isolates a selected Line', () => {
    const all = createQuizSession(course, { lineId: 'all', rng: lowRng });
    const selected = createQuizSession(course, { lineId: 'queens-pawn', rng: lowRng });

    expect(all.items.map(({ question }) => question.id)).toEqual(
      expect.arrayContaining(['develop-knight', 'claim-centre']),
    );
    expect(all.items).toHaveLength(2);
    expect(selected.items.map(({ question }) => question.id)).toEqual(['claim-centre']);
  });

  it.each(['unquizzed-line', 'unknown-line'])(
    'does not fall back to All Lines for an empty quiz selection (%s)',
    (lineId) => {
      expect(createQuizSession(course, { lineId, rng: lowRng }).items).toEqual([]);
    },
  );

  it('takes the position and annotations immediately after the question’s 1-based ply', () => {
    const session = createQuizSession(course, { lineId: 'open-game', rng: lowRng });

    expect(session.items[0]).toMatchObject({
      fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2',
      lastMove: ['g1', 'f3'],
      arrows: [{ orig: 'f3', dest: 'e5', brush: 'red' }],
      san: 'Nf3',
      moveLabel: '2.',
      moveSequenceCaption: '1.e4 e5 2.Nf3',
    });
  });

  it('shuffles all four choices deterministically and keeps the correct index with its answer', () => {
    const [low] = createQuizSession(course, { lineId: 'open-game', rng: lowRng }).items;
    const [repeat] = createQuizSession(course, { lineId: 'open-game', rng: lowRng }).items;
    const [high] = createQuizSession(course, { lineId: 'open-game', rng: highRng }).items;

    expect(low!.options).toEqual(repeat!.options);
    expect(low!.options).not.toEqual(high!.options);
    for (const item of [low!, high!]) {
      expect([...item.options].sort()).toEqual([
        'Attack e5',
        'Pin the c6 knight',
        'Prepare queenside castling',
        'Trade bishops',
      ]);
      expect(item.options[item.correctIndex]).toBe('Attack e5');
    }
  });

  it('locks a missed first attempt even if the player then chooses the correct answer', () => {
    const start = createQuizSession(course, { lineId: 'open-game', rng: lowRng });
    const item = start.items[0]!;
    const wrongIndex = item.correctIndex === 0 ? 1 : 0;
    const missed = submitQuizAnswer(start, wrongIndex);

    expect(missed.answers).toHaveLength(1);
    expect(missed.score).toBe(0);
    expect(missed.masteredQuestionIds).toEqual([]);
    expect(missed.missedItems).toEqual([expect.objectContaining({ question: developKnight })]);
    const firstAttempt = structuredClone(missed.answers);
    expect(submitQuizAnswer(missed, item.correctIndex)).toMatchObject({
      answers: firstAttempt,
      score: 0,
      masteredQuestionIds: [],
      missedItems: [expect.objectContaining({ question: developKnight })],
    });
  });

  it('advances only after grading and completes after the last answered question', () => {
    const start = createQuizSession(course, { lineId: 'all', rng: lowRng });

    expect(nextQuizQuestion(start)).toMatchObject({ currentIndex: 0, completed: false });
    const first = start.items[0]!;
    const answered = submitQuizAnswer(start, first.correctIndex);
    expect(answered).toMatchObject({
      score: 1,
      masteredQuestionIds: [first.question.id],
      missedItems: [],
      currentIndex: 0,
      completed: false,
    });

    const advanced = nextQuizQuestion(answered);
    expect(advanced).toMatchObject({ currentIndex: 1, completed: false });
    const final = advanced.items[1]!;
    const finished = nextQuizQuestion(submitQuizAnswer(advanced, final.correctIndex));
    expect(finished).toMatchObject({
      completed: true,
      score: 2,
      masteredQuestionIds: [first.question.id, final.question.id],
    });
  });

  it('restarts a finished quiz with clean grading state and freshly shuffled choices', () => {
    const start = createQuizSession(course, { lineId: 'open-game', rng: lowRng });
    const item = start.items[0]!;
    const finished = nextQuizQuestion(submitQuizAnswer(start, item.correctIndex));
    const restarted = restartQuizSession(finished, highRng);

    expect(restarted).toMatchObject({
      lineId: 'open-game',
      currentIndex: 0,
      answers: [],
      score: 0,
      completed: false,
      masteredQuestionIds: [],
    });
    expect(restarted.items.map(({ question }) => question.id)).toEqual(['develop-knight']);
    expect(restarted.items[0]!.options).not.toEqual(item.options);
  });
});

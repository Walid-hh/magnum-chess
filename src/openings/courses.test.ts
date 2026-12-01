import { SQUARES, validateFen } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { openingCatalog } from './catalog';
import { replayOpeningMoves } from './session';
import type { OpeningCourse, OpeningLine, OpeningMoveStep, OpeningPlan } from './types';

// T3 and T4 run against the catalog before T1 adds these fields to the model.
type CourseContentUnderTest = Omit<OpeningCourse, 'lines'> & {
  thumbnail?: { fen: string; lastMove: string[]; caption: string };
  history?: { origin: string; eraAndMasters: string; modernRole: string };
  plan: OpeningPlan & {
    piecePlacement?: string[];
    opponentCounterplay?: string[];
    commonMistakes?: string[];
  };
  lines: (Omit<OpeningLine, 'moves'> & {
    moves: (OpeningMoveStep & { badge?: string })[];
  })[];
  quiz?: {
    id: string;
    lineId: string;
    ply: number;
    prompt?: string;
    correctAnswer: string;
    distractors: string[];
    explanation: string;
  }[];
};

const nonBlank = /\S/;
const moveBadges = ['key-idea', 'pawn-break', 'typical-trap', 'critical-defense', 'turning-point'];

describe('Opening Catalog courses', () => {
  it('ships the 16 curated Opening Courses with their side and target Skill Level', () => {
    expect(
      openingCatalog.list().map((course) => [course.name, course.side, course.skillLevel]),
    ).toEqual([
      ['Italian Game', 'white', 'Beginner'],
      ['London System', 'white', 'Beginner'],
      ['Vienna Gambit', 'white', 'Intermediate'],
      ['Evans Gambit', 'white', 'Intermediate'],
      ['Danish Gambit', 'white', 'Intermediate'],
      ['Queen’s Gambit', 'white', 'Intermediate'],
      ['Ruy Lopez', 'white', 'Advanced'],
      ['Catalan', 'white', 'Advanced'],
      ['Caro-Kann Defense', 'black', 'Beginner'],
      ['Queen’s Gambit Declined', 'black', 'Beginner'],
      ['Scandinavian Defense', 'black', 'Beginner'],
      ['French Defense', 'black', 'Intermediate'],
      ['Sicilian Defense', 'black', 'Intermediate'],
      ['King’s Indian Defense', 'black', 'Intermediate'],
      ['Sicilian Dragon', 'black', 'Advanced'],
      ['Sicilian Najdorf', 'black', 'Advanced'],
    ]);
  });

  it('teaches the bishop pressure on c3 after Scandinavian 8…Bb4 without a joint attack claim', () => {
    const course: CourseContentUnderTest = openingCatalog.get('scandinavian-defense')!;
    const line = course.lines.find(({ id }) => id === 'main-line-qa5')!;
    const move = line.moves[15]!;
    const quiz = course.quiz!.find(({ lineId, ply }) => lineId === line.id && ply === 16)!;

    // The bishop on b4 attacks c3 and occupies the queen's diagonal from a5.
    const jointAttack =
      /\bis (?:pinned and )?(?:pinned|attacked) by (?:both |the )?bishop and (?:the )?queen/i;
    for (const [surface, note] of [
      ['Learn Mode', [move.explanation, move.details].join(' ')],
      ['Opening Move Quiz', [quiz.prompt, quiz.correctAnswer, quiz.explanation].join(' ')],
    ]) {
      expect.soft(note, surface).toMatch(/\bc3\b/i);
      expect.soft(note, surface).not.toMatch(jointAttack);
    }
  });

  describe.each(openingCatalog.list().map((course) => [course.name, course] as const))(
    '%s',
    (_name, catalogCourse) => {
      const course: CourseContentUnderTest = catalogCourse;

      it('has 3–5 uniquely named Lines, each explaining every move', () => {
        expect(course.lines.length).toBeGreaterThanOrEqual(3);
        expect(course.lines.length).toBeLessThanOrEqual(5);
        expect(new Set(course.lines.map((line) => line.id)).size).toBe(course.lines.length);
        for (const line of course.lines) {
          expect(line.moves.every((move) => move.explanation.trim().length > 0)).toBe(true);
        }
      });

      it.each([
        ...course.lines.map((line) => [`Line "${line.name}"`, line.moves] as const),
        [`Model Game "${course.modelGame.title}"`, course.modelGame.moves] as const,
      ])('every move of %s is legal and written in canonical SAN', (_label, moves) => {
        const played = replayOpeningMoves(moves);
        expect(played.map((ply) => ply.san)).toEqual(moves.map((move) => move.san));
      });

      it('has a legal thumbnail with last-move squares and a caption', () => {
        const { thumbnail } = course;
        expect(thumbnail, 'thumbnail').toBeDefined();
        expect(validateFen(thumbnail?.fen ?? '')).toMatchObject({ ok: true });
        expect(thumbnail?.lastMove).toHaveLength(2);
        for (const square of thumbnail?.lastMove ?? []) {
          expect(SQUARES).toContain(square);
        }
        expect(thumbnail?.caption).toMatch(nonBlank);
      });

      it('explains the opening’s origin, era and masters, and modern role', () => {
        expect(course.history).toMatchObject({
          origin: expect.stringMatching(nonBlank),
          eraAndMasters: expect.stringMatching(nonBlank),
          modernRole: expect.stringMatching(nonBlank),
        });
      });

      it('covers piece placement, opponent counterplay, and common mistakes in the Plan', () => {
        for (const field of ['piecePlacement', 'opponentCounterplay', 'commonMistakes'] as const) {
          const entries = course.plan[field];
          expect(Array.isArray(entries), field).toBe(true);
          expect(entries?.length ?? 0, field).toBeGreaterThan(0);
          for (const entry of entries ?? []) {
            expect(entry, field).toMatch(nonBlank);
          }
        }
      });

      it('explains each badged move in detail and compares a key decision in every Line', () => {
        for (const line of course.lines) {
          const badgedMoves = line.moves.filter((move) => move.badge !== undefined);
          for (const move of badgedMoves) {
            expect(move.details, `${line.name}, ${move.san}`).toMatch(nonBlank);
          }
          expect(line.moves, line.name).toContainEqual(
            expect.objectContaining({ whyNot: expect.stringMatching(nonBlank) }),
          );
        }
      });

      it('tags two to four pivotal moves in every Line with Move Badges', () => {
        for (const line of course.lines) {
          const badgedMoves = line.moves.filter((move) => move.badge !== undefined);
          expect(badgedMoves.length, line.name).toBeGreaterThanOrEqual(2);
          expect(badgedMoves.length, line.name).toBeLessThanOrEqual(4);
          for (const move of badgedMoves) {
            expect(moveBadges, `${line.name}, ${move.san}`).toContain(move.badge);
          }
        }
      });

      it('has a valid Opening Move Quiz question bank covering every Line', () => {
        const questions = course.quiz ?? [];
        for (const line of course.lines) {
          const lineQuestions = questions.filter((question) => question.lineId === line.id);
          expect(lineQuestions.length, line.name).toBeGreaterThanOrEqual(3);
        }

        expect(new Set(questions.map((question) => question.id)).size).toBe(questions.length);

        for (const question of questions) {
          const line = course.lines.find((line) => line.id === question.lineId);
          const { correctAnswer, distractors, explanation, id, ply } = question;
          expect(Number.isInteger(ply) && ply >= 1 && ply <= (line?.moves.length ?? 0), id).toBe(
            true,
          );
          expect(Array.isArray(distractors), id).toBe(true);
          expect(distractors, id).toHaveLength(3);
          const choices = [correctAnswer, ...distractors];
          for (const choice of choices) {
            expect(choice, id).toMatch(nonBlank);
          }
          expect(new Set(choices.map((choice) => choice.trim())).size, id).toBe(4);
          expect(explanation, id).toMatch(nonBlank);
        }
      });
    },
  );
});

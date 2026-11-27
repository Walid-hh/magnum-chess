import type { Key } from 'chessground/types';
import type { BoardArrow, BoardSquareHighlight } from '../domain';
import { moveSequenceCaption } from './authoring';
import { moveLabel, replayOpeningMoves, type SessionPly } from './session';
import type { OpeningCourse, OpeningQuizQuestion } from './types';

/** Returns a number in [0, 1), like `Math.random`. Injected for deterministic tests. */
export type QuizRng = () => number;

/** `'all'` quizzes every Line of the course; otherwise only the named Line. */
export type QuizLineFilter = 'all' | (string & {});

/** One question ready to show: the position right after the move, plus shuffled choices. */
export interface QuizItem {
  question: OpeningQuizQuestion;
  fen: string;
  lastMove: [Key, Key];
  arrows: BoardArrow[];
  highlights: BoardSquareHighlight[];
  san: string;
  /** e.g. "3." or "3…" for the move being asked about. */
  moveLabel: string;
  /** Numbered moves up to and including the asked move, e.g. `1.e4 e5 2.Nf3`. */
  moveSequenceCaption: string;
  /** The correct answer and three distractors, shuffled. */
  options: string[];
  correctIndex: number;
}

export interface QuizAnswer {
  questionId: string;
  chosenIndex: number;
  correct: boolean;
}

/** Immutable Opening Move Quiz state. `answers[i]` is the single graded attempt at `items[i]`. */
export interface QuizSession {
  courseId: string;
  lineId: QuizLineFilter;
  items: QuizItem[];
  currentIndex: number;
  answers: QuizAnswer[];
  score: number;
  /** Questions answered correctly in this run, in answer order. */
  masteredQuestionIds: string[];
  /** Items answered wrongly in this run, for the end-of-quiz review. */
  missedItems: QuizItem[];
  completed: boolean;
}

export interface QuizSessionOptions {
  lineId?: QuizLineFilter;
  rng?: QuizRng;
}

function shuffle<T>(values: readonly T[], rng: QuizRng): T[] {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.min(i, Math.floor(rng() * (i + 1)));
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return result;
}

function withShuffledOptions(
  item: Omit<QuizItem, 'options' | 'correctIndex'>,
  rng: QuizRng,
): QuizItem {
  const { correctAnswer, distractors } = item.question;
  const options = shuffle([correctAnswer, ...distractors], rng);
  return { ...item, options, correctIndex: options.indexOf(correctAnswer) };
}

function buildItems(course: OpeningCourse, lineId: QuizLineFilter, rng: QuizRng): QuizItem[] {
  const replayed = new Map<string, SessionPly[]>();
  const pliesFor = (id: string): SessionPly[] => {
    let plies = replayed.get(id);
    if (!plies) {
      const line = course.lines.find((candidate) => candidate.id === id);
      if (!line) {
        throw new Error(`Opening Course "${course.id}" quiz references unknown Line "${id}"`);
      }
      plies = replayOpeningMoves(line.moves);
      replayed.set(id, plies);
    }
    return plies;
  };

  return (course.quiz ?? [])
    .filter((question) => lineId === 'all' || question.lineId === lineId)
    .map((question) => {
      const plies = pliesFor(question.lineId);
      const ply = plies[question.ply - 1];
      if (!Number.isInteger(question.ply) || !ply) {
        throw new Error(
          `Quiz question "${question.id}" points at ply ${question.ply} of Line "${question.lineId}"`,
        );
      }
      return withShuffledOptions(
        {
          question,
          fen: ply.fen,
          lastMove: [ply.from, ply.to],
          arrows: ply.arrows,
          highlights: ply.highlights,
          san: ply.san,
          moveLabel: moveLabel(question.ply - 1),
          moveSequenceCaption: moveSequenceCaption(
            plies.slice(0, question.ply).map(({ san }) => san),
          ),
        },
        rng,
      );
    });
}

function freshSession(courseId: string, lineId: QuizLineFilter, items: QuizItem[]): QuizSession {
  return {
    courseId,
    lineId,
    items,
    currentIndex: 0,
    answers: [],
    score: 0,
    masteredQuestionIds: [],
    missedItems: [],
    completed: false,
  };
}

/**
 * Starts an Opening Move Quiz. An unknown or unquizzed `lineId` yields an empty quiz
 * rather than falling back to All Lines.
 */
export function createQuizSession(
  course: OpeningCourse,
  { lineId = 'all', rng = Math.random }: QuizSessionOptions = {},
): QuizSession {
  return freshSession(course.id, lineId, buildItems(course, lineId, rng));
}

/** Grades the first attempt at the current question. Later attempts at it are ignored. */
export function submitQuizAnswer(session: QuizSession, chosenIndex: number): QuizSession {
  const item = session.items[session.currentIndex];
  if (
    session.completed ||
    !item ||
    session.answers.length > session.currentIndex ||
    !Number.isInteger(chosenIndex) ||
    chosenIndex < 0 ||
    chosenIndex >= item.options.length
  ) {
    return session;
  }
  const correct = chosenIndex === item.correctIndex;
  return {
    ...session,
    answers: [...session.answers, { questionId: item.question.id, chosenIndex, correct }],
    score: session.score + (correct ? 1 : 0),
    masteredQuestionIds: correct
      ? [...session.masteredQuestionIds, item.question.id]
      : session.masteredQuestionIds,
    missedItems: correct ? session.missedItems : [...session.missedItems, item],
  };
}

/** Moves on once the current question is graded; completes the quiz after the last one. */
export function nextQuizQuestion(session: QuizSession): QuizSession {
  if (session.completed || session.answers.length <= session.currentIndex) {
    return session;
  }
  if (session.currentIndex >= session.items.length - 1) {
    return { ...session, completed: true };
  }
  return { ...session, currentIndex: session.currentIndex + 1 };
}

/** Same questions and filter, clean grading state, choices re-shuffled. */
export function restartQuizSession(session: QuizSession, rng: QuizRng = Math.random): QuizSession {
  return freshSession(
    session.courseId,
    session.lineId,
    session.items.map((item) => withShuffledOptions(item, rng)),
  );
}

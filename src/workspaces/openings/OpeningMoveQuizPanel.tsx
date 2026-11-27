import { useEffect, useRef, useState } from 'react';
import { ChessBoard } from '../../components/board';
import {
  createQuizSession,
  nextQuizQuestion,
  restartQuizSession,
  submitQuizAnswer,
  type OpeningCourse,
  type QuizLineFilter,
  type QuizSession,
} from '../../openings';
import { useAppStore } from '../../store/useAppStore';

export interface OpeningMoveQuizPanelProps {
  course: OpeningCourse;
  lineFilter: QuizLineFilter;
  focusLineFilter: boolean;
  onLineFilterChange: (lineFilter: QuizLineFilter) => void;
  /** Called as soon as a question is answered correctly, so mastery survives leaving mid-quiz. */
  onQuestionMastered: (questionId: string) => void;
}

/**
 * The Opening Move Quiz: the position after a Line's move, four candidate ideas, one attempt.
 * Remount (via `key`) to start a fresh session; changing the Line filter does so.
 */
export function OpeningMoveQuizPanel({
  course,
  lineFilter,
  focusLineFilter,
  onLineFilterChange,
  onQuestionMastered,
}: OpeningMoveQuizPanelProps) {
  const preferences = useAppStore((s) => s.preferences);
  const [session, setSession] = useState<QuizSession>(() =>
    createQuizSession(course, { lineId: lineFilter }),
  );
  const promptRef = useRef<HTMLHeadingElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const summaryRef = useRef<HTMLHeadingElement>(null);
  const moveFocus = useRef<'prompt' | 'feedback' | 'summary' | null>(null);

  const item = session.items[session.currentIndex];
  const answer = session.answers[session.currentIndex];
  const total = session.items.length;

  useEffect(() => {
    const target = moveFocus.current;
    moveFocus.current = null;
    if (target === 'prompt') promptRef.current?.focus();
    else if (target === 'feedback') feedbackRef.current?.focus();
    else if (target === 'summary') summaryRef.current?.focus();
  }, [session]);

  const choose = (chosenIndex: number) => {
    const next = submitQuizAnswer(session, chosenIndex);
    if (next === session) return;
    const graded = next.answers[next.currentIndex];
    if (graded?.correct) onQuestionMastered(graded.questionId);
    moveFocus.current = 'feedback';
    setSession(next);
  };

  const advance = () => {
    const next = nextQuizQuestion(session);
    moveFocus.current = next.completed ? 'summary' : 'prompt';
    setSession(next);
  };

  const retake = () => {
    moveFocus.current = 'prompt';
    setSession(restartQuizSession(session));
  };

  const lineName = (id: string) => course.lines.find((line) => line.id === id)?.name ?? id;
  const filterLabel = lineFilter === 'all' ? 'All Lines' : lineName(lineFilter);

  const filters = (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Quiz Lines">
      <button
        type="button"
        className="quiet-btn text-sm"
        aria-pressed={lineFilter === 'all'}
        autoFocus={focusLineFilter && lineFilter === 'all'}
        onClick={() => lineFilter !== 'all' && onLineFilterChange('all')}
      >
        All Lines
      </button>
      {course.lines.map((line) => (
        <button
          key={line.id}
          type="button"
          className="quiet-btn text-sm"
          aria-pressed={lineFilter === line.id}
          autoFocus={focusLineFilter && lineFilter === line.id}
          onClick={() => lineFilter !== line.id && onLineFilterChange(line.id)}
        >
          {line.name}
        </button>
      ))}
    </div>
  );

  if (total === 0) {
    return (
      <div className="grid gap-4">
        {filters}
        <p className="text-[var(--muted)]">No Opening Move Quiz questions for {filterLabel} yet.</p>
      </div>
    );
  }

  if (session.completed) {
    return (
      <div className="grid gap-4">
        {filters}
        <section className="surface-card grid max-w-3xl gap-4" aria-label="Quiz summary">
          <div>
            <span className="eyebrow">Quiz complete · {filterLabel}</span>
            <h2 ref={summaryRef} tabIndex={-1} className="text-2xl">
              Score: {session.score} / {total}
            </h2>
          </div>
          <section className="grid gap-3" aria-label="Missed questions">
            <h3 className="font-semibold">Missed questions</h3>
            {session.missedItems.length === 0 ? (
              <p className="text-sm text-[var(--muted)]">You answered every question correctly.</p>
            ) : (
              session.missedItems.map((missed) => {
                const chosen = session.answers.find(
                  (graded) => graded.questionId === missed.question.id,
                );
                return (
                  <article
                    key={missed.question.id}
                    className="quiz-review grid gap-1"
                    aria-label={`${missed.moveLabel} ${missed.san}`}
                  >
                    <strong>
                      {missed.moveLabel} {missed.san} · {lineName(missed.question.lineId)}
                    </strong>
                    <p className="text-sm text-[var(--bad)]">
                      Your answer: {chosen ? missed.options[chosen.chosenIndex] : '—'}
                    </p>
                    <p className="text-sm text-[var(--good)]">
                      Correct answer: {missed.question.correctAnswer}
                    </p>
                    <p className="text-sm text-[var(--muted)]">{missed.question.explanation}</p>
                  </article>
                );
              })
            )}
          </section>
          <div>
            <button type="button" className="primary-btn" onClick={retake}>
              Retake quiz
            </button>
          </div>
        </section>
      </div>
    );
  }

  if (!item) return null;
  const locked = answer !== undefined;
  const isLast = session.currentIndex === total - 1;

  return (
    <div className="grid gap-4">
      {filters}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,560px)_minmax(0,1fr)]">
        <figure className="grid gap-2">
          <ChessBoard
            fen={item.fen}
            orientation={course.side}
            interactive={false}
            lastMove={item.lastMove}
            arrows={item.arrows}
            highlights={item.highlights}
            showCoordinates={preferences.showCoordinates}
            showSquareCoordinates={preferences.showSquareCoordinates}
            soundEnabled={preferences.soundEnabled}
            ariaLabel={`${course.name} Opening Move Quiz board`}
          />
          <figcaption className="text-sm text-[var(--muted)]">
            After {item.moveSequenceCaption}
          </figcaption>
        </figure>

        <section className="surface-card grid gap-4" aria-label="Quiz question">
          <div className="grid gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="eyebrow">
                Question {session.currentIndex + 1} of {total}
              </span>
              <span className="text-xs text-[var(--muted)]">{lineName(item.question.lineId)}</span>
            </div>
            <div className="quiz-progress" aria-hidden="true">
              <div style={{ width: `${(100 * (session.currentIndex + 1)) / total}%` }} />
            </div>
          </div>
          <h2 ref={promptRef} tabIndex={-1} className="text-xl">
            {item.question.prompt}
          </h2>

          <div className="grid gap-2" role="group" aria-label="Answer choices">
            {item.options.map((option, index) => {
              const result = !locked
                ? undefined
                : index === item.correctIndex
                  ? 'correct'
                  : index === answer.chosenIndex
                    ? 'incorrect'
                    : undefined;
              return (
                <button
                  key={option}
                  type="button"
                  className="quiz-answer"
                  data-result={result}
                  disabled={locked}
                  onClick={() => choose(index)}
                >
                  {option}
                </button>
              );
            })}
          </div>

          {locked && (
            <>
              <div
                ref={feedbackRef}
                tabIndex={-1}
                className="quiz-feedback"
                data-result={answer.correct ? 'correct' : 'incorrect'}
                role="status"
              >
                <strong>{answer.correct ? 'Correct!' : 'Incorrect'}</strong>
                <p>{item.question.explanation}</p>
              </div>
              <div>
                <button type="button" className="primary-btn" onClick={advance}>
                  {isLast ? 'See results →' : 'Next question →'}
                </button>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}

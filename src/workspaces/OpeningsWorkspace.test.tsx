import { Chess } from 'chess.js';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { emptyOpeningProgress, openingCatalog } from '../openings';
import { caroKann } from '../openings/courses/black/caroKann';
import { italianGame } from '../openings/courses/white/italianGame';
import { createMemoryStorage, setStorageRepository, type StorageRepository } from '../storage';
import { resetAppStoreForTests, useAppStore } from '../store/useAppStore';
import { OpeningCourseView } from './openings/OpeningCourseView';
import { OpeningsWorkspace } from './OpeningsWorkspace';
import { TrainingHubWorkspace } from './TrainingHubWorkspace';

// Content contracts from tickets #18–#22. Keep the UI tests runnable before
// the production types and authored content land.
type CourseThumbnail = { caption: string; lastMove: [string, string] };
type QuizQuestion = {
  id: string;
  lineId: string;
  ply: number;
  prompt: string;
  correctAnswer: string;
  distractors: [string, string, string];
  explanation: string;
};

const details = 'The pawn on e4 controls d5 and opens the f1 bishop’s diagonal.';
const whyNot = 'Starting with h3 spends a tempo without contesting the centre.';
const piecePlacement = 'Develop the light-squared bishop to c4.';
const opponentCounterplay = 'Watch for Black’s central break with …d5.';
const commonMistake = 'Avoid attacking f7 before developing the queenside.';
const history = {
  origin: 'Italian masters recorded the opening in the sixteenth century.',
  eraAndMasters: 'Greco published early examples of the Italian Game.',
  modernRole: 'Modern players often prefer the quiet d3 systems.',
};
const italianMainLine = italianGame.lines[0]!;
const teachingCourse = {
  ...italianGame,
  lines: [
    {
      ...italianMainLine,
      moves: [
        { ...italianMainLine.moves[0]!, details, whyNot, badge: 'key-idea' as const },
        ...italianMainLine.moves.slice(1),
      ],
    },
    ...italianGame.lines.slice(1),
  ],
  plan: {
    ...italianGame.plan,
    piecePlacement: [piecePlacement],
    opponentCounterplay: [opponentCounterplay],
    commonMistakes: [commonMistake],
  },
  history,
};

function renderTeachingCourse() {
  render(
    <OpeningCourseView
      course={teachingCourse}
      onBack={() => undefined}
      onToggleBookmark={() => undefined}
      onLineLearned={() => undefined}
      onDrillCompleted={() => undefined}
    />,
  );
}

function courseCard(name: string) {
  return within(screen.getByRole('article', { name }));
}

async function openCourse(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.click(courseCard(name).getByRole('button', { name: /open opening course/i }));
}

describe('Openings workspace', () => {
  let storage: StorageRepository;

  beforeEach(() => {
    storage = createMemoryStorage();
    setStorageRepository(storage);
    resetAppStoreForTests();
  });

  it('persists a bookmark from the Opening Catalog and filters to Bookmarked courses', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<OpeningsWorkspace />);

    await user.click(screen.getByRole('button', { name: 'Bookmark Evans Gambit' }));
    await waitFor(async () =>
      expect((await storage.getOpeningProgress('evans-gambit'))?.bookmarked).toBe(true),
    );

    await user.click(screen.getByRole('button', { name: 'Bookmarked' }));
    const courses = screen.getByLabelText('Opening Courses');
    expect(
      within(courses)
        .getAllByRole('heading', { level: 2 })
        .map((h) => h.textContent),
    ).toEqual(['Evans Gambit']);

    unmount();
    render(<OpeningsWorkspace />);
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Bookmark Evans Gambit' })).toHaveAttribute(
        'aria-pressed',
        'true',
      ),
    );
  });

  it('navigates a Line in Learn Mode with the keyboard and board controls, records it learned, and hands off to Analysis', async () => {
    const user = userEvent.setup();
    render(<OpeningsWorkspace />);

    const italian = screen.getByRole('article', { name: 'Italian Game' });
    await user.click(within(italian).getByRole('button', { name: /open opening course/i }));
    expect(screen.getByRole('heading', { level: 1, name: 'Italian Game' })).toBeInTheDocument();

    await user.keyboard('{ArrowRight}');
    const explanation = screen.getByRole('region', { name: 'Move explanation' });
    expect(explanation).toHaveTextContent('1. e4');
    expect(explanation).toHaveTextContent('Claims the centre and opens lines');

    const toolbar = screen.getByRole('toolbar', { name: 'Board controls' });
    const navigation = screen.getByRole('group', { name: 'Move navigation' });
    expect(toolbar).toContainElement(navigation);
    await user.click(within(navigation).getByRole('button', { name: 'Go to end' }));
    await waitFor(async () =>
      expect((await storage.getOpeningProgress('italian-game'))?.completedLineIds).toEqual([
        'giuoco-piano-c3-d4',
      ]),
    );

    screen.getByRole('region', { name: 'Italian Game Learn Mode board' }).focus();
    await user.keyboard('{ArrowUp}{ArrowRight}{ArrowRight}');
    await user.click(screen.getByRole('button', { name: /open in analysis/i }));
    const state = useAppStore.getState();
    expect(state.activeWorkspace).toBe('analysis');
    expect(state.handoff).toMatchObject({
      fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2',
      pgn: '1. e4 e5',
      sourceWorkspace: 'openings',
      orientation: 'white',
    });
  });

  it('jumps to checkmate in the Model Game and prevents sparring from that position', async () => {
    const user = userEvent.setup();
    render(<OpeningsWorkspace />);

    const italian = screen.getByRole('article', { name: 'Italian Game' });
    await user.click(within(italian).getByRole('button', { name: /open opening course/i }));
    await user.click(screen.getByRole('button', { name: 'Model Game' }));
    expect(screen.getByRole('button', { name: 'Spar vs. Bot' })).toBeEnabled();

    const toolbar = screen.getByRole('toolbar', { name: 'Board controls' });
    const navigation = screen.getByRole('group', { name: 'Move navigation' });
    expect(toolbar).toContainElement(navigation);
    const end = within(navigation).getByRole('button', { name: 'Go to end' });
    await user.click(end);

    expect(screen.getByRole('region', { name: 'Move explanation' })).toHaveTextContent('20. Qf7#');
    expect(end).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Spar vs. Bot' }));

    expect(useAppStore.getState().activeWorkspace).not.toBe('bots');
  });

  it('preserves the active Line position when clicking the selected Learn Mode control', async () => {
    const user = userEvent.setup();
    render(<OpeningsWorkspace />);
    await openCourse(user, 'Italian Game');
    await user.click(screen.getByRole('button', { name: 'Next move' }));
    const explanation = screen.getByRole('region', { name: 'Move explanation' });
    expect(explanation).toHaveTextContent('1. e4');

    await user.click(screen.getByRole('button', { name: 'Learn Mode', pressed: true }));

    expect(explanation).toHaveTextContent('1. e4');
  });

  it('resumes an Opening Course from Training Hub at the first unfinished Line', async () => {
    const user = userEvent.setup();
    await storage.saveOpeningProgress({
      ...emptyOpeningProgress('italian-game'),
      completedLineIds: ['giuoco-piano-c3-d4'],
      drilledLineIds: ['giuoco-piano-c3-d4'],
    });
    const hub = render(<TrainingHubWorkspace />);
    await user.click(await screen.findByRole('button', { name: 'Resume Italian Game' }));
    hub.unmount();
    render(<OpeningsWorkspace />);

    await screen.findByRole('heading', { level: 1, name: 'Italian Game' });
    const lines = within(screen.getByRole('group', { name: 'Lines' }));
    expect(lines.getByRole('button', { name: 'Giuoco Pianissimo: slow build-up' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('switches a Black Opening Course into Drill Mode with the board oriented to Black', async () => {
    const user = userEvent.setup();
    render(<OpeningsWorkspace />);

    const caroKann = screen.getByRole('article', { name: 'Caro-Kann Defense' });
    await user.click(within(caroKann).getByRole('button', { name: /open opening course/i }));
    await user.click(screen.getByRole('button', { name: 'Drill Mode' }));

    expect(screen.queryByRole('group', { name: 'Move navigation' })).not.toBeInTheDocument();
    expect(
      screen.getByRole('region', { name: 'Caro-Kann Defense Drill Mode board' }),
    ).toHaveAttribute('data-orientation', 'black');
    expect(screen.getByRole('status', { name: 'Drill feedback' })).toHaveTextContent(
      'Your move as Black',
    );

    await user.click(screen.getByRole('button', { name: 'Hint' }));
    expect(screen.getByRole('status', { name: 'Drill feedback' })).toHaveTextContent(
      'move the highlighted piece',
    );
  });

  it('shows each Opening Catalog card’s defining position and caption', async () => {
    render(<OpeningsWorkspace />);

    for (const course of openingCatalog.list()) {
      const card = courseCard(course.name);
      const thumbnail = await card.findByRole('img');
      const { caption, lastMove } = (course as typeof course & { thumbnail: CourseThumbnail })
        .thumbnail;
      expect(card.getByText(caption)).toBeVisible();
      expect(within(thumbnail).queryByRole('button')).not.toBeInTheDocument();

      if (course.name === 'Italian Game' || course.name === 'Caro-Kann Defense') {
        expect(thumbnail).toHaveAttribute(
          'data-orientation',
          course.name === 'Italian Game' ? 'white' : 'black',
        );
        expect(thumbnail.querySelector('[data-square]')?.getAttribute('data-square')).toBe(
          course.name === 'Italian Game' ? 'a8' : 'h1',
        );
        const highlightedSquares = Array.from(
          thumbnail.querySelectorAll('[data-square][data-last-move="true"]'),
          (square) => square.getAttribute('data-square'),
        );
        expect(highlightedSquares.sort()).toEqual([...lastMove].sort());
      }
    }
  });

  it('shows the badge and both teaching notes when Learn Mode reaches a tagged move', async () => {
    const user = userEvent.setup();
    renderTeachingCourse();

    await user.click(screen.getByRole('button', { name: 'Next move' }));
    const explanation = within(screen.getByRole('region', { name: 'Move explanation' }));
    expect(explanation.getByText('Key idea')).toBeVisible();
    expect(explanation.getByText(/Claims the centre and opens lines/)).toBeVisible();
    expect(explanation.getByText(details)).toBeVisible();
    expect(explanation.getByText(whyNot)).toBeVisible();
  });

  it('switches reference tabs in Learn Mode, keeps them in Model Game, and hides them in Drill Mode', async () => {
    const user = userEvent.setup();
    renderTeachingCourse();

    const referenceTabs = ['Plan', 'Piece Placement', 'Counterplay & Traps', 'History'];
    expect(screen.getAllByRole('tab').map((tab) => tab.textContent?.trim())).toEqual(referenceTabs);
    expect(screen.getByText(teachingCourse.plan.summary)).toBeVisible();

    await user.click(screen.getByRole('tab', { name: 'Piece Placement' }));
    expect(screen.getByText(piecePlacement)).toBeVisible();
    expect(screen.queryByText(teachingCourse.plan.summary)).not.toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Counterplay & Traps' }));
    expect(screen.getByText(opponentCounterplay)).toBeVisible();
    expect(screen.getByText(commonMistake)).toBeVisible();
    expect(screen.queryByText(piecePlacement)).not.toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'History' }));
    for (const paragraph of Object.values(history)) {
      expect(screen.getByText(paragraph)).toBeVisible();
    }
    expect(screen.queryByText(opponentCounterplay)).not.toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Plan' }));
    expect(screen.getByText(teachingCourse.plan.summary)).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Model Game' }));
    expect(screen.getAllByRole('tab')).toHaveLength(4);
    await user.click(screen.getByRole('tab', { name: 'History' }));
    expect(screen.getByText(history.origin)).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Drill Mode' }));
    expect(screen.queryByRole('tab', { name: 'History', hidden: true })).not.toBeInTheDocument();
    expect(screen.queryByText(history.origin)).not.toBeInTheDocument();
    expect(screen.queryByText(teachingCourse.plan.summary)).not.toBeInTheDocument();
  });

  it('starts the Opening Move Quiz for the Line just completed in Learn Mode', async () => {
    const user = userEvent.setup();
    render(<OpeningsWorkspace />);
    await openCourse(user, 'Caro-Kann Defense');

    const line = caroKann.lines[1]!;
    await user.click(screen.getByRole('button', { name: line.name }));
    expect(screen.queryByRole('button', { name: /quiz this line/i })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Go to end' }));
    screen.getByRole('button', { name: /quiz this line/i }).focus();
    await user.keyboard('{Enter}');

    expect(screen.getByRole('button', { name: 'Opening Move Quiz' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    const selectedLine = screen.getByRole('button', { name: /Advance Variation: Short System/ });
    expect(selectedLine).toHaveAttribute('aria-pressed', 'true');
    expect(selectedLine).toHaveFocus();
    const { quiz } = caroKann as typeof caroKann & { quiz: QuizQuestion[] };
    const lineQuestionCount = quiz.filter((question) => question.lineId === line.id).length;
    expect(screen.getByText(`Question 1 of ${lineQuestionCount}`)).toBeVisible();
    const firstQuestion = quiz.find((question) => question.lineId === line.id)!;
    await user.click(screen.getByRole('button', { name: firstQuestion.distractors[0] }));
    expect(screen.getByText(firstQuestion.explanation)).toBeVisible();
    screen.getByRole('button', { name: 'All Lines' }).focus();
    await user.keyboard('{Enter}');

    expect(screen.getByRole('button', { name: 'All Lines' })).toHaveFocus();
    expect(screen.getByText(`Question 1 of ${quiz.length}`)).toBeVisible();
    expect(screen.queryByText(firstQuestion.explanation)).not.toBeInTheDocument();
    const choices = within(screen.getByRole('group', { name: 'Answer choices' }));
    expect(choices.getByRole('button', { name: quiz[0]!.correctAnswer })).toBeEnabled();
  });

  it('grades an All Lines Opening Move Quiz once per question and persists mastery in both views', async () => {
    const user = userEvent.setup();
    await storage.saveOpeningProgress({
      ...emptyOpeningProgress(caroKann.id),
      masteredQuizQuestionIds: ['retired-question'],
    });
    render(<OpeningsWorkspace />);
    await openCourse(user, 'Caro-Kann Defense');
    await user.click(screen.getByRole('button', { name: 'Opening Move Quiz' }));

    const { quiz } = caroKann as typeof caroKann & { quiz: QuizQuestion[] };
    const firstQuestion = quiz[0]!;
    const missed = quiz[1]!;
    expect(screen.getByRole('button', { name: 'All Lines' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.queryByRole('tab', { name: 'History', hidden: true })).not.toBeInTheDocument();
    expect(screen.queryByText(caroKann.plan.summary)).not.toBeInTheDocument();
    expect(screen.getByText(`Question 1 of ${quiz.length}`)).toBeVisible();

    const board = screen.getByRole('region', { name: /opening move quiz board/i });
    const line = caroKann.lines.find(({ id }) => id === firstQuestion.lineId)!;
    const chess = new Chess();
    for (const move of line.moves.slice(0, firstQuestion.ply)) chess.move(move.san);
    expect(board).toHaveAttribute('data-orientation', 'black');
    expect(board).toHaveAttribute('data-fen', chess.fen());
    expect(screen.getByRole('heading', { name: firstQuestion.prompt })).toBeVisible();

    const choices = () => within(screen.getByRole('group', { name: 'Answer choices' }));
    expect(
      choices()
        .getAllByRole('button')
        .map((button) => button.textContent?.trim())
        .sort(),
    ).toEqual([firstQuestion.correctAnswer, ...firstQuestion.distractors].sort());

    await user.click(choices().getByRole('button', { name: firstQuestion.correctAnswer }));
    expect(screen.getByText(/^Correct!?$/i)).toBeVisible();
    expect(screen.getByText(firstQuestion.explanation)).toBeVisible();
    const mastery = new RegExp(`Quiz:\\s*1\\s*/\\s*${quiz.length}\\b`);
    expect(await screen.findByText(mastery)).toBeVisible();
    expect(await storage.getOpeningProgress(caroKann.id)).toMatchObject({
      masteredQuizQuestionIds: ['retired-question', firstQuestion.id],
    });

    const nextQuestion = () =>
      user.click(screen.getByRole('button', { name: /next question|see results/i }));
    await nextQuestion();
    await user.click(choices().getByRole('button', { name: missed.distractors[0] }));
    expect(screen.getByText(/^(incorrect|not quite)[.!]?$/i)).toBeVisible();
    expect(screen.getByText(missed.explanation)).toBeVisible();
    const correctChoice = choices().getByRole('button', { name: missed.correctAnswer });
    expect(correctChoice).toBeDisabled();
    await user.click(correctChoice);
    await nextQuestion();

    for (const question of quiz.slice(2)) {
      await user.click(choices().getByRole('button', { name: question.distractors[0] }));
      await nextQuestion();
    }

    expect(
      screen.getByText(new RegExp(`^(?:Score:\\s*)?1\\s*/\\s*${quiz.length}$`, 'i')),
    ).toBeVisible();
    const review = within(screen.getByRole('region', { name: /missed questions/i }));
    expect(review.getByText(missed.distractors[0], { exact: false })).toBeVisible();
    expect(review.getByText(missed.correctAnswer, { exact: false })).toBeVisible();
    expect(review.getByText(missed.explanation)).toBeVisible();
    expect(await storage.getOpeningProgress(caroKann.id)).toMatchObject({
      masteredQuizQuestionIds: ['retired-question', firstQuestion.id],
    });

    await user.click(screen.getByRole('button', { name: /retake quiz/i }));
    expect(screen.getByText(`Question 1 of ${quiz.length}`)).toBeVisible();
    expect(screen.getByRole('button', { name: firstQuestion.correctAnswer })).toBeEnabled();
    await user.click(screen.getByRole('button', { name: 'Opening Catalog' }));
    expect(courseCard('Caro-Kann Defense').getByText(mastery)).toBeVisible();
  });
});

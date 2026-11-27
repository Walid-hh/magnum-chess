import { describe, expect, it } from 'vitest';
import { STARTING_FEN } from '../domain';
import { createMemoryStorage } from '../storage';
import { modelGameMoves, step } from './authoring';
import {
  createDrillSession,
  getDrillView,
  recordDrillCompletion,
  requestDrillHint,
  restartDrill,
  retryDrillMove,
  submitDrillMove,
} from './drillSession';
import type { OpeningCourse } from './types';

const AFTER_E4 = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';
const AFTER_E4_E5_NF3 = 'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2';

function fixtureCourse(side: OpeningCourse['side']): OpeningCourse {
  return {
    id: `fixture-${side}`,
    name: 'Fixture',
    side,
    skillLevel: 'Beginner',
    eco: 'C20',
    tagline: '',
    plan: { summary: '', strategicGoals: [], pawnStructure: '', keyIdeas: [] },
    lines: [
      {
        id: 'open-game',
        name: 'Open game',
        summary: '',
        moves: [
          step('e4', 'Centre.'),
          step('e5', 'Mirror.'),
          step('Nf3', 'Hits e5.'),
          step('Nc6', 'Defends e5.'),
        ],
      },
    ],
    modelGame: {
      title: '',
      white: '',
      black: '',
      year: null,
      event: '',
      result: '1-0',
      summary: '',
      moves: modelGameMoves('1.e4'),
    },
  };
}

const blackCourse = fixtureCourse('black');
const whiteCourse = fixtureCourse('white');

describe('DrillSession (Drill Mode)', () => {
  it('auto-plays White’s first move and orients the board to Black in a Black course', () => {
    const view = getDrillView(createDrillSession(blackCourse, 'open-game'));
    expect(view).toMatchObject({
      fen: AFTER_E4,
      orientation: 'black',
      lastMove: ['e2', 'e4'],
      playerMovesPlayed: 0,
      playerMovesTotal: 2,
    });
  });

  it('waits for the player’s first move in a White course, then auto-plays the reply', () => {
    let session = createDrillSession(whiteCourse, 'open-game');
    expect(getDrillView(session)).toMatchObject({ fen: STARTING_FEN, orientation: 'white' });

    session = submitDrillMove(session, 'e4');
    expect(getDrillView(session)).toMatchObject({
      lastMove: ['e7', 'e5'],
      explanation: 'Centre.',
      playerMovesPlayed: 1,
    });
    expect(session.lastVerdict).toBe('correct');
  });

  it('rejects a wrong move without advancing, then lets the player retry', () => {
    const start = createDrillSession(blackCourse, 'open-game');
    const wrong = submitDrillMove(start, 'd5');
    expect(wrong).toMatchObject({
      ply: start.ply,
      mistakes: 1,
      lastVerdict: 'wrong',
      rejectedSan: 'd5',
    });
    expect(getDrillView(wrong).fen).toBe(AFTER_E4);

    const retried = retryDrillMove(wrong);
    expect(retried).toMatchObject({ lastVerdict: null, rejectedSan: null, mistakes: 1 });

    const correct = submitDrillMove(retried, 'e5');
    expect(getDrillView(correct).fen).toBe(AFTER_E4_E5_NF3);
  });

  it('escalates hints from the piece to the exact move, then resets them after a correct move', () => {
    let session = createDrillSession(blackCourse, 'open-game');

    session = requestDrillHint(session);
    expect(getDrillView(session)).toMatchObject({
      highlights: [{ square: 'e7', brush: 'blue' }],
      arrows: [],
    });

    session = requestDrillHint(session);
    expect(getDrillView(session)).toMatchObject({
      highlights: [],
      arrows: [{ orig: 'e7', dest: 'e5', brush: 'green' }],
    });
    expect(requestDrillHint(session)).toBe(session);
    expect(session.assisted).toBe(true);

    session = submitDrillMove(session, 'e5');
    expect(getDrillView(session)).toMatchObject({ highlights: [], arrows: [] });
  });

  it('records a completed drill as a drilled Line, keeping bookmarks and learned Lines', async () => {
    const storage = createMemoryStorage({
      openingProgress: [
        {
          courseId: 'fixture-black',
          bookmarked: true,
          completedLineIds: ['open-game'],
          drilledLineIds: ['other-line'],
          masteredQuizQuestionIds: [],
        },
      ],
    });
    let session = submitDrillMove(createDrillSession(blackCourse, 'open-game'), 'e5');

    expect(await recordDrillCompletion(storage, session)).toBeNull();
    expect((await storage.getOpeningProgress('fixture-black'))?.drilledLineIds).toEqual([
      'other-line',
    ]);

    session = submitDrillMove(session, 'Nc6');
    expect(getDrillView(session).isComplete).toBe(true);
    await recordDrillCompletion(storage, session);
    await recordDrillCompletion(storage, session);

    expect(await storage.getOpeningProgress('fixture-black')).toMatchObject({
      bookmarked: true,
      completedLineIds: ['open-game'],
      drilledLineIds: ['other-line', 'open-game'],
    });
  });

  it('restarts the Line from the first player move with a clean score', () => {
    const done = submitDrillMove(
      submitDrillMove(submitDrillMove(createDrillSession(blackCourse, 'open-game'), 'd5'), 'e5'),
      'Nc6',
    );
    const restarted = restartDrill(done);
    expect(restarted).toMatchObject({ ply: 1, mistakes: 0, assisted: false });
    expect(getDrillView(restarted).fen).toBe(AFTER_E4);
  });
});

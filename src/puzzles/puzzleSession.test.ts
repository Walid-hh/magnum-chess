import { createMemoryStorage } from '../storage';
import { CLASSIC_PUZZLES, filterPuzzles, pickNextPuzzle } from './catalog';
import {
  createPuzzleSession,
  getAttemptResult,
  getPuzzleHint,
  playOpponentReply,
  recordPuzzleOutcome,
  requestHint,
  submitPuzzleMove,
  type PuzzleSession,
} from './puzzleSession';
import type { Puzzle } from './types';

function classic(slug: string): Puzzle {
  const puzzle = CLASSIC_PUZZLES.find((p) => p.id === `classic-${slug}`);
  if (!puzzle) throw new Error(`missing classic ${slug}`);
  return puzzle;
}

/** Plays the player's solution moves, letting the opponent reply, until `stopBefore` remain. */
function playSolution(session: PuzzleSession, stopBefore = 0): PuzzleSession {
  let current = session;
  while (
    current.status === 'playing' &&
    current.puzzle.moves.length - current.cursor > stopBefore
  ) {
    current = submitPuzzleMove(current, current.puzzle.moves[current.cursor]!);
    current = playOpponentReply(current);
  }
  return current;
}

describe('PuzzleSession', () => {
  it.each([
    ['opera-game', 'white', '3rkb1r/p2nqppp/5n2/1B2p1B1/4P3/1Q6/PPP2PPP/2KR3R w k - 3 13'],
    [
      'blackburne-shilling',
      'black',
      'r1bqkbnr/pppp1ppp/8/4N3/2BnP3/8/PPPP1PPP/RNBQK2R b KQkq - 0 4',
    ],
  ])('plays the setup move of %s and orients the board to %s', (slug, side, fen) => {
    const session = createPuzzleSession(classic(slug));
    expect(session.playerColor).toBe(side);
    expect(session.fen).toBe(fen);
    expect(session.status).toBe('playing');
  });

  it('progresses through a multi-move Puzzle with automatic opponent replies until solved', () => {
    let session = createPuzzleSession(classic('opera-game'));
    session = submitPuzzleMove(session, 'd1d7');
    expect(session.status).toBe('opponentToMove');
    session = playOpponentReply(session);
    expect(session.history.at(-1)).toMatchObject({ san: 'Rxd7', by: 'opponent' });
    expect(session.status).toBe('playing');

    session = playSolution(session);
    expect(session.status).toBe('solved');
    expect(session.history.map((m) => m.san).slice(-1)).toEqual(['Rd8#']);
    expect(getAttemptResult(session)).toBe('clean');
  });

  it('accepts an alternate legal checkmate that differs from the solution move', () => {
    // Ed. Lasker – Thomas ends with Kd2#, but O-O-O# mates too.
    const beforeMate = playSolution(createPuzzleSession(classic('ed-lasker-thomas')), 1);
    expect(beforeMate.puzzle.moves[beforeMate.cursor]).toBe('e1d2');

    const solved = submitPuzzleMove(beforeMate, 'e1c1');
    expect(solved.status).toBe('solved');
    expect(solved.lastVerdict).toBe('correct');
    expect(getAttemptResult(solved)).toBe('clean');
  });

  it('rejects a wrong move without changing the board and marks the attempt failed', () => {
    const start = createPuzzleSession(classic('opera-game'));
    const wrong = submitPuzzleMove(start, 'g5f6'); // legal capture, but not the solution
    expect(wrong.lastVerdict).toBe('wrong');
    expect(wrong.fen).toBe(start.fen);
    expect(getAttemptResult(wrong)).toBe('failed');

    const illegal = submitPuzzleMove(start, 'd1d8');
    expect(illegal.lastVerdict).toBe('illegal');
    expect(illegal.failed).toBe(false);

    // The player may continue, but a later solve stays a failed attempt.
    expect(getAttemptResult(playSolution(wrong))).toBe('failed');
  });

  it('escalates the Hint Ladder Concept → Piece → Move and marks the attempt assisted', () => {
    let session = createPuzzleSession(classic('opera-game'));
    expect(getPuzzleHint(session)).toMatchObject({ tier: 0, concept: null, square: null });

    session = requestHint(session);
    const concept = getPuzzleHint(session);
    expect(concept.concept).toMatch(/^Back-Rank Mate:/);
    expect(concept).toMatchObject({ square: null, arrow: null, san: null });
    expect(session.assisted).toBe(true);

    session = requestHint(session);
    expect(getPuzzleHint(session)).toMatchObject({ square: 'd1', arrow: null });

    session = requestHint(requestHint(session));
    expect(getPuzzleHint(session)).toMatchObject({
      tier: 3,
      arrow: { orig: 'd1', dest: 'd7' },
      san: 'Rxd7',
    });

    // Hints reset for the next solution move, but the attempt stays assisted.
    session = playOpponentReply(submitPuzzleMove(session, 'd1d7'));
    expect(getPuzzleHint(session).tier).toBe(0);
    expect(getAttemptResult(playSolution(session))).toBe('assisted');
  });

  it("updates Boden's Mate Concept hint from two moves to one", () => {
    const start = requestHint(createPuzzleSession(classic('bodens-mate')));
    expect(getPuzzleHint(start).concept).toMatch(/mate in (?:2|two)\b/i);

    const afterCapture = playOpponentReply(submitPuzzleMove(start, 'f6c3'));
    expect(getPuzzleHint(requestHint(afterCapture)).concept).toMatch(/mate in (?:1|one)\b/i);
  });

  it('records clean, assisted and failed attempts and streaks via StorageRepository', async () => {
    const storage = createMemoryStorage();
    const ts = '2026-11-24T10:00:00.000Z';

    expect(
      await recordPuzzleOutcome(storage, createPuzzleSession(classic('opera-game')), ts),
    ).toBeNull();

    await recordPuzzleOutcome(
      storage,
      playSolution(createPuzzleSession(classic('opera-game'))),
      ts,
    );
    const assisted = playSolution(requestHint(createPuzzleSession(classic('fools-mate'))));
    let stats = await recordPuzzleOutcome(storage, assisted, ts);
    expect(stats).toMatchObject({
      solvedClean: 1,
      solvedAssisted: 1,
      currentStreak: 2,
      bestStreak: 2,
      solvedPuzzleIds: ['classic-opera-game'],
      assistedPuzzleIds: ['classic-fools-mate'],
    });

    const failed = submitPuzzleMove(createPuzzleSession(classic('scholars-mate')), 'h5h7');
    stats = await recordPuzzleOutcome(storage, failed, ts);
    expect(stats).toMatchObject({ failedAttempts: 1, currentStreak: 0, bestStreak: 2 });
  });
});

describe('Puzzle filters', () => {
  it('combines the Classic Puzzles pack, theme and Skill Level filters', () => {
    const ids = filterPuzzles({
      pack: 'classics',
      theme: 'doubleCheck',
      skillLevel: 'Intermediate',
    }).map((p) => p.id);
    expect(ids).toEqual(['classic-reti-tartakower']);
  });

  it('picks an unsolved Puzzle other than the current one', () => {
    const pool = [classic('opera-game'), classic('fools-mate'), classic('saavedra')];
    const next = pickNextPuzzle(pool, {
      currentId: 'classic-opera-game',
      solvedIds: ['classic-fools-mate'],
      random: () => 0,
    });
    expect(next?.id).toBe('classic-saavedra');
  });
});

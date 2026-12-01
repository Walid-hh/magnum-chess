import { describe, expect, it } from 'vitest';
import { STARTING_FEN } from '../domain';
import { FakeEngineAdapter, fakeLine } from '../engine';
import {
  StockfishBotEngine,
  applyBotMove,
  canTakeBack,
  currentFen,
  exportPgn,
  getBotProfile,
  playBotTurn,
  resign,
  startBotSession,
  submitPlayerMove,
  takeBack,
  type BotSessionState,
} from '.';

const clara = getBotProfile('club-clara')!;
const AFTER_E4_E5 = 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2';

/** Random source that returns the given values in order. */
function sequence(...values: number[]): () => number {
  let i = 0;
  return () => values[i++] ?? 0;
}

function play(state: BotSessionState | null, move: string): BotSessionState {
  const next = state && submitPlayerMove(state, move);
  if (!next) throw new Error(`illegal or out-of-turn move ${move}`);
  return next;
}

/** BotEngine whose Bot always plays the scripted best line for each position. */
function scriptedBot(positions: Record<string, string>) {
  const fake = new FakeEngineAdapter({
    positions: Object.fromEntries(
      Object.entries(positions).map(([fen, uci]) => [fen, [fakeLine(1, { cp: 0 }, [uci])]]),
    ),
  });
  return new StockfishBotEngine(fake, { random: () => 0.99 });
}

describe('BotSession', () => {
  it('lets the Bot open when the player takes Black, then waits for the player', async () => {
    const engine = scriptedBot({ [STARTING_FEN]: 'e2e4' });
    const session = startBotSession({ bot: clara, side: 'random', random: () => 0.7 });

    expect(session.playerSide).toBe('black');
    expect(session.status).toBe('bot-turn');
    expect(submitPlayerMove(session, 'e7e5')).toBeNull();

    const afterBot = await playBotTurn(session, engine);
    expect(afterBot?.moves.map((m) => [m.san, m.by])).toEqual([['e4', 'bot']]);
    expect(afterBot?.status).toBe('player-turn');
    expect(afterBot && (await playBotTurn(afterBot, engine))).toBeNull();
  });

  it('hands the move to the Bot after a White player moves', () => {
    const session = play(startBotSession({ bot: clara, side: 'white' }), 'e2e4');
    expect(session.status).toBe('bot-turn');
    expect(submitPlayerMove(session, 'd2d4')).toBeNull();
  });

  it('starts sparring from a handed-off Line position, keeping its history out of takebacks', () => {
    const session = startBotSession({
      bot: clara,
      side: 'white',
      fen: AFTER_E4_E5,
      pgn: '1. e4 e5 2. Nf3 Nc6',
      label: 'Italian Game — Giuoco Piano',
    });

    expect(currentFen(session)).toBe(AFTER_E4_E5);
    expect(session.moves.map((m) => m.san)).toEqual(['e4', 'e5']);
    expect(session.status).toBe('player-turn');
    expect(canTakeBack(session)).toBe(false);

    const afterNf3 = play(session, 'g1f3');
    expect(exportPgn(afterNf3, { date: '2026.11.24' })).toMatch(/\n\n1\. e4 e5 2\. Nf3 \*$/);
  });

  it('keeps the whole history when the handed-off position repeats an earlier one', () => {
    const session = startBotSession({
      bot: clara,
      side: 'white',
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 4 3',
      pgn: '1. Nf3 Nf6 2. Ng1 Ng8',
    });

    expect(session.moves.map((m) => m.san)).toEqual(['Nf3', 'Nf6', 'Ng1', 'Ng8']);
  });

  it('starts from a bare FEN and exports it as the PGN setup position', () => {
    const fen = 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3';
    const session = play(startBotSession({ bot: clara, side: 'white', fen }), 'f1b5');

    const pgn = exportPgn(session, { date: '2026.11.24' });
    expect(pgn).toContain(`[FEN "${fen}"]`);
    expect(pgn).toContain('[SetUp "1"]');
    expect(pgn).toMatch(/3\. Bb5 \*$/);
  });

  it('rejects an invalid handed-off FEN', () => {
    expect(() => startBotSession({ bot: clara, side: 'white', fen: 'not a fen' })).toThrow(
      'Invalid FEN',
    );
  });

  it('takes back the Bot reply and the player move together, or just the player move while the Bot thinks', () => {
    const afterE4 = play(startBotSession({ bot: clara, side: 'white' }), 'e2e4');
    expect(takeBack(afterE4)).toMatchObject({ moves: [], status: 'player-turn' });

    const afterNf3 = play(applyBotMove(afterE4, 'e7e5'), 'g1f3');
    const afterNc6 = applyBotMove(afterNf3, 'b8c6')!;
    const undone = takeBack(afterNc6);
    expect(undone?.moves.map((m) => m.san)).toEqual(['e4', 'e5']);
    expect(undone?.status).toBe('player-turn');
  });

  it('ends the game on resignation with the Bot as winner and refuses takebacks', () => {
    const session = resign(
      play(
        startBotSession({ bot: clara, side: 'black', fen: AFTER_E4_E5.replace(' w ', ' b ') }),
        'g8f6',
      ),
    );
    expect(session.result).toEqual({ winner: 'white', reason: 'resignation' });
    expect(session.status).toBe('game-over');
    expect(takeBack(session)).toBeNull();
    expect(exportPgn(session, { date: '2026.11.24' })).toMatch(/\[Result "1-0"\][\s\S]*1-0$/);
  });

  it.each([
    { fen: '6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', move: 'Ra8', winner: 'white', reason: 'checkmate' },
    { fen: '7k/8/8/5Q2/8/8/8/K7 w - - 0 1', move: 'Qf7', winner: null, reason: 'stalemate' },
    {
      fen: 'k7/8/8/8/8/8/r7/K7 w - - 0 1',
      move: 'Kxa2',
      winner: null,
      reason: 'insufficient-material',
    },
    { fen: 'k7/8/8/8/8/8/8/KR6 w - - 99 80', move: 'Rb2', winner: null, reason: 'fifty-move-rule' },
  ])('detects $reason after the player moves', ({ fen, move, winner, reason }) => {
    const session = play(startBotSession({ bot: clara, side: 'white', fen }), move);
    expect(session.status).toBe('game-over');
    expect(session.result).toEqual({ winner, reason });
  });

  it('detects threefold repetition across handed-off history and played moves', () => {
    const session = startBotSession({
      bot: clara,
      side: 'black',
      pgn: '1. Nf3 Nf6 2. Ng1 Ng8 3. Nf3 Nf6 4. Ng1',
    });
    expect(session.status).toBe('player-turn');
    expect(play(session, 'Ng8').result).toEqual({ winner: null, reason: 'threefold-repetition' });
  });
});

describe('StockfishBotEngine', () => {
  it.each([
    {
      id: 'rookie-rosa',
      uciOptions: { UCI_LimitStrength: false, 'Skill Level': 0 },
      multiPv: 6,
    },
    {
      id: 'steady-sam',
      uciOptions: { UCI_LimitStrength: true, UCI_Elo: 1500, 'Skill Level': 7 },
      multiPv: 3,
    },
  ])('configures Stockfish strength for $id', async ({ id, uciOptions, multiPv }) => {
    const fake = new FakeEngineAdapter({ fallback: [fakeLine(1, { cp: 20 }, ['e2e4'])] });
    const bot = getBotProfile(id)!;
    await new StockfishBotEngine(fake).chooseMove(STARTING_FEN, bot);

    expect(fake.calls[0]?.options).toMatchObject({
      uciOptions,
      multiPv,
      depth: bot.stockfish.depth,
      movetime: bot.stockfish.movetime,
    });
    expect(fake.calls[0]?.options.uciOptions).toEqual(uciOptions);
  });

  // Club Clara: noiseCp 150, blunderChance 0.06.
  const lines = [
    fakeLine(1, { cp: 50 }, ['e7e5']), // illegal for White: ignored
    fakeLine(2, { cp: 40 }, ['e2e4']),
    fakeLine(3, { cp: -50 }, ['d2d4']), // 90 cp worse: within noise
    fakeLine(4, { cp: -400 }, ['a2a3']), // 440 cp worse: only on a slip
  ];

  it.each([
    { random: [0.5, 0.99], expected: 'd2d4', why: 'picks among lines within its noise window' },
    { random: [0.5, 0], expected: 'e2e4', why: 'plays the best legal line' },
    { random: [0.01, 0.99], expected: 'a2a3', why: 'slips into any candidate on a blunder roll' },
  ])('$why', async ({ random, expected }) => {
    const fake = new FakeEngineAdapter({ fallback: lines });
    const engine = new StockfishBotEngine(fake, { random: sequence(...random) });
    expect(await engine.chooseMove(STARTING_FEN, clara)).toBe(expected);
  });

  it('keeps a stale shallower move out of a blunder roll when several moves are deepest', async () => {
    const fake = new FakeEngineAdapter({
      // Rank 1 holds a depth-1 leftover in place of the illegal line.
      fallback: [fakeLine(1, { cp: -900 }, ['h2h4'], 1), ...lines.slice(1)],
    });
    const engine = new StockfishBotEngine(fake, { random: sequence(0.01, 0.99) });
    expect(await engine.chooseMove(STARTING_FEN, clara)).toBe('a2a3');
  });

  it('ranks lines from Black’s point of view when Black is to move', async () => {
    const fen = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';
    const fake = new FakeEngineAdapter({
      fallback: [fakeLine(1, { cp: -30 }, ['c7c5']), fakeLine(2, { cp: 300 }, ['g7g5'])],
    });
    const engine = new StockfishBotEngine(fake, { random: sequence(0.5, 0.99) });
    expect(await engine.chooseMove(fen, clara)).toBe('c7c5');
  });
});

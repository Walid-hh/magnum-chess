import { describe, expect, it, vi } from 'vitest';
import { createGameImportAdapter } from './gameImport';
import { ImportError, type FetchLike, type ImportPlatform } from './types';

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status });
}

/** Stub `fetch` answering from a URL → response table; unknown URLs are 404s. */
function stubFetch(routes: Record<string, () => Response>) {
  return vi.fn<FetchLike>(async (url) => (routes[url] ?? (() => json({}, 404)))());
}

const ARCHIVES = 'https://api.chess.com/pub/player/magnus/games/archives';
const OCT = 'https://api.chess.com/pub/player/magnus/games/2026/10';
const NOV = 'https://api.chess.com/pub/player/magnus/games/2026/11';

describe('Chess.com import', () => {
  it('normalizes the newest archive games first and skips variants', async () => {
    const fetch = stubFetch({
      [ARCHIVES]: () => json({ archives: [OCT, NOV] }),
      [NOV]: () =>
        json({
          games: [
            {
              url: 'https://www.chess.com/game/live/111',
              uuid: 'u-111',
              pgn: '[White "Magnus"]\n[Black "Hikaru"]\n[Result "0-1"]\n\n1. e4 e5 0-1',
              time_control: '180+2',
              end_time: 1_793_000_000,
              rules: 'chess',
              white: { username: 'Magnus', rating: 2850, result: 'resigned' },
              black: { username: 'Hikaru', rating: 2800, result: 'win' },
            },
            {
              url: 'https://www.chess.com/game/live/112',
              pgn: '1. e4 e5 *',
              time_control: '60',
              end_time: 1_793_100_000,
              rules: 'chess960',
              white: { username: 'Magnus', result: 'win' },
              black: { username: 'Fabi', result: 'resigned' },
            },
          ],
        }),
      [OCT]: () =>
        json({
          games: [
            {
              url: 'https://www.chess.com/game/daily/99',
              uuid: 'u-99',
              pgn: '1. d4 d5 1/2-1/2',
              time_control: '1/86400',
              end_time: 1_790_000_000,
              rules: 'chess',
              white: { username: 'Anish', result: 'agreed' },
              black: { username: 'Magnus', result: 'agreed' },
            },
          ],
        }),
    });

    const games = await createGameImportAdapter({ fetch }).fetchRecentGames(
      'chesscom',
      ' Magnus ',
      2,
    );

    expect(games).toEqual([
      {
        id: 'chesscom:u-111',
        platform: 'chesscom',
        white: { username: 'Magnus', rating: 2850 },
        black: { username: 'Hikaru', rating: 2800 },
        result: '0-1',
        timeControl: '3+2',
        playedAt: new Date(1_793_000_000_000).toISOString(),
        pgn: '[White "Magnus"]\n[Black "Hikaru"]\n[Result "0-1"]\n\n1. e4 e5 0-1',
        url: 'https://www.chess.com/game/live/111',
      },
      expect.objectContaining({ id: 'chesscom:u-99', result: '1/2-1/2', timeControl: 'Daily' }),
    ]);
  });
});

describe('Lichess import', () => {
  it('parses the NDJSON export into games, skipping blank lines and variants', async () => {
    const lines = [
      {
        id: 'abcd1234',
        variant: 'standard',
        speed: 'blitz',
        status: 'mate',
        lastMoveAt: 1_793_000_000_000,
        winner: 'white',
        clock: { initial: 300, increment: 3 },
        players: {
          white: { user: { name: 'DrNykterstein' }, rating: 3100 },
          black: { aiLevel: 8 },
        },
        pgn: '[Event "Rated blitz game"]\n\n1. e4 e5 1-0\n\n\n',
      },
      { id: 'zh000001', variant: 'crazyhouse', pgn: '1. e4 *' },
      {
        id: 'corr0001',
        variant: 'standard',
        speed: 'correspondence',
        status: 'draw',
        createdAt: 1_790_000_000_000,
        players: { white: { user: { name: 'A' } }, black: { user: { name: 'B' } } },
        pgn: '1. d4 d5 1/2-1/2',
      },
    ];
    const ndjson = `${lines.map((line) => JSON.stringify(line)).join('\n')}\n\n`;
    const url =
      'https://lichess.org/api/games/user/DrNykterstein?max=5&pgnInJson=true&clocks=false&evals=false';
    const fetch = stubFetch({ [url]: () => new Response(ndjson) });

    const games = await createGameImportAdapter({ fetch }).fetchRecentGames(
      'lichess',
      'DrNykterstein',
      5,
    );

    expect(fetch.mock.calls[0]?.[1]).toMatchObject({
      headers: { Accept: 'application/x-ndjson' },
    });
    expect(games).toEqual([
      {
        id: 'lichess:abcd1234',
        platform: 'lichess',
        white: { username: 'DrNykterstein', rating: 3100 },
        black: { username: 'Stockfish level 8' },
        result: '1-0',
        timeControl: '5+3',
        playedAt: new Date(1_793_000_000_000).toISOString(),
        pgn: '[Event "Rated blitz game"]\n\n1. e4 e5 1-0',
        url: 'https://lichess.org/abcd1234',
      },
      expect.objectContaining({ result: '1/2-1/2', timeControl: 'Correspondence' }),
    ]);
  });
});

describe('Malformed API rows', () => {
  it('skips null and malformed Lichess rows without aborting the import', async () => {
    const valid = { id: 'good0001', pgn: '1. e4 e5 *', lastMoveAt: 1_793_000_000_000 };
    const ndjson = [
      'null',
      JSON.stringify({ id: 'badtime1', pgn: '1. d4 *', lastMoveAt: 1e20 }),
      JSON.stringify({ id: 'badpgn01', pgn: 42 }),
      '{not json',
      JSON.stringify(valid),
    ].join('\n');
    const fetch = vi.fn<FetchLike>(async () => new Response(ndjson));

    const games = await createGameImportAdapter({ fetch }).fetchRecentGames('lichess', 'someone');

    expect(games.map((g) => [g.id, g.playedAt])).toEqual([
      ['lichess:badtime1', new Date(0).toISOString()],
      ['lichess:good0001', new Date(1_793_000_000_000).toISOString()],
    ]);
  });

  it('only fetches Chess.com archive URLs on the public player API', async () => {
    const fetch = stubFetch({
      [ARCHIVES]: () =>
        json({
          archives: [
            'https://evil.example/pub/player/magnus/games/2026/10',
            'http://api.chess.com/pub/player/magnus/games/2026/10',
            'not a url',
            NOV,
          ],
        }),
      [NOV]: () => json({ games: [null, { uuid: 'u-1', pgn: '1. e4 *', end_time: 'soon' }] }),
    });

    const games = await createGameImportAdapter({ fetch }).fetchRecentGames('chesscom', 'magnus');

    expect(fetch.mock.calls.map(([url]) => url)).toEqual([ARCHIVES, NOV]);
    expect(games.map((g) => g.id)).toEqual(['chesscom:u-1']);
  });
});

describe('Game import errors', () => {
  it('gives up with a network error when the site does not answer in time', async () => {
    vi.useFakeTimers();
    try {
      const fetch = vi.fn<FetchLike>(
        (_url, init) =>
          new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener('abort', () => reject(new Error('aborted')));
          }),
      );
      const pending = createGameImportAdapter({ fetch })
        .fetchRecentGames('lichess', 'someone', 5, { timeoutMs: 1000 })
        .catch((caught: unknown) => caught);
      await vi.advanceTimersByTimeAsync(1000);
      expect(await pending).toMatchObject({ code: 'network' });
    } finally {
      vi.useRealTimers();
    }
  });

  it.each<{ name: string; platform: ImportPlatform; fetch: FetchLike; code: string }>([
    {
      name: 'an unknown username (404)',
      platform: 'chesscom',
      fetch: async () => json({ message: 'not found' }, 404),
      code: 'not-found',
    },
    {
      name: 'a rate limit (429)',
      platform: 'lichess',
      fetch: async () => new Response('', { status: 429 }),
      code: 'rate-limited',
    },
    {
      name: 'a network failure',
      platform: 'lichess',
      fetch: async () => {
        throw new TypeError('Failed to fetch');
      },
      code: 'network',
    },
    {
      name: 'a player with no archives',
      platform: 'chesscom',
      fetch: async () => json({ archives: [] }),
      code: 'empty',
    },
    {
      name: 'an empty NDJSON export',
      platform: 'lichess',
      fetch: async () => new Response(''),
      code: 'empty',
    },
  ])('reports $name with an actionable error and the PGN-paste fallback', async (row) => {
    const error = await createGameImportAdapter({ fetch: row.fetch })
      .fetchRecentGames(row.platform, 'someone')
      .catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ImportError);
    expect((error as ImportError).code).toBe(row.code);
    expect((error as ImportError).message).toMatch(/paste/i);
  });

  it('rejects an invalid username without calling the network', async () => {
    const fetch = vi.fn<FetchLike>();
    await expect(
      createGameImportAdapter({ fetch }).fetchRecentGames('lichess', 'bad name!'),
    ).rejects.toMatchObject({ code: 'invalid-username' });
    expect(fetch).not.toHaveBeenCalled();
  });
});

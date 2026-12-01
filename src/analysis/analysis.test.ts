import { describe, expect, it } from 'vitest';
import {
  createAnalysisState,
  getMainLine,
  isOnMainLine,
  navigate,
  parseAnalysisInput,
  parsePgn,
  playMove,
  returnToMainLine,
  type AnalysisState,
  type GameTree,
} from '.';
import { formatMoveSequence, uciLineToSan } from './san';

const sans = (tree: GameTree, fromId?: string) =>
  getMainLine(tree, fromId)
    .slice(1)
    .map((n) => n.move?.san);

function mustParse(pgn: string): GameTree {
  const result = parsePgn(pgn);
  if (!result.ok) throw new Error(result.error);
  return result.value;
}

function play(state: AnalysisState, ...moves: string[]): AnalysisState {
  return moves.reduce((s, m) => {
    const next = playMove(s, m);
    if (!next) throw new Error(`illegal ${m}`);
    return next;
  }, state);
}

describe('PGN parsing', () => {
  it('reads headers, comments, NAGs and nested side variations', () => {
    const tree = mustParse(`[Event "Casual"]
[White "Morphy"]
[Black "Duke"]

1. e4 e5 {Open game} 2. Nf3!? (2. Bc4 Nf6 (2... Bc5 3. Qh5) 3. d3) 2... d6 $2 3. d4 1-0`);

    expect(tree.headers).toEqual({
      Event: 'Casual',
      White: 'Morphy',
      Black: 'Duke',
      Result: '1-0',
    });
    expect(sans(tree)).toEqual(['e4', 'e5', 'Nf3', 'd6', 'd4']);

    const [e4, e5, nf3, d6] = getMainLine(tree).slice(1);
    expect(e5?.comment).toBe('Open game');
    expect(nf3?.nags).toEqual([5]);
    expect(d6?.nags).toEqual([2]);

    // 2. Bc4 is a side variation of 2. Nf3, branching after 1... e5.
    const bc4Id = e5!.children[1]!;
    expect(getMainLine(tree, bc4Id).map((n) => n.move?.san)).toEqual(['Bc4', 'Nf6', 'd3']);
    // 2... Bc5 is a nested variation replacing 2... Nf6.
    const bc4 = tree.nodes[bc4Id]!;
    expect(getMainLine(tree, bc4.children[1]).map((n) => n.move?.san)).toEqual(['Bc5', 'Qh5']);
    expect(e4?.children).toHaveLength(1);
  });

  it('starts from the FEN header with Black to move', () => {
    const tree = mustParse(`[SetUp "1"]
[FEN "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1"]

1... c5 2. Nf3 *`);
    expect(sans(tree)).toEqual(['c5', 'Nf3']);
  });

  it('reads a header value containing "]" and a NAG glued to its move', () => {
    const tree = mustParse('[Event "Club [Final]"]\n\n1. e4$1 e5');
    expect(tree.headers.Event).toBe('Club [Final]');
    expect(sans(tree)).toEqual(['e4', 'e5']);
    expect(getMainLine(tree)[1]?.nags).toEqual([1]);
  });

  it('keeps the result of bare movetext as the Result header', () => {
    expect(mustParse('1. e4 e5 1-0').headers).toEqual({ Result: '1-0' });
  });
});

describe('Analysis input validation', () => {
  it('rejects a mainline PGN null move', () => {
    expect(parseAnalysisInput('1. e4 e5 2. -- Nf6')).toMatchObject({ ok: false });
  });

  it.each([
    { name: 'empty input', input: '   ', error: 'Paste a PGN game or a FEN position' },
    {
      name: 'illegal move names the move',
      input: '1. e4 e5 2. Ke3 Nc6',
      error: '"Ke3" is not a legal move at 2.',
    },
    {
      name: 'illegal Black move numbers it as Black',
      input: '1. e4 e5 2. Nf3 Ke2',
      error: '"Ke2" is not a legal move at 2...',
    },
    { name: 'gibberish text', input: 'hello world', error: '"hello" is not a legal move' },
    {
      name: 'unclosed variation',
      input: '1. e4 (1. d4 d5 2. c4',
      error: 'missing its closing ")"',
    },
    { name: 'a stray closing bracket', input: '1. e4 ]', error: 'unexpected "]"' },
    {
      name: 'variations nested too deeply',
      input: `1. e4 ${'(1. d4 '.repeat(33)}${')'.repeat(33)}`,
      error: 'nested deeper than 32',
    },
    { name: 'stray closing parenthesis', input: '1. e4 e5) 2. Nf3', error: 'unexpected ")"' },
    { name: 'variation before any move', input: '( 1. d4 ) 1. e4', error: 'must follow a move' },
    {
      name: 'unterminated comment',
      input: '1. e4 {never closed',
      error: 'missing its closing "}"',
    },
    {
      name: 'invalid FEN header',
      input: '[FEN "8/8/8/8/8/8/8/8 w - - 0 1"]\n\n*',
      error: 'FEN header is not valid',
    },
    {
      name: 'FEN with a bad side to move',
      input: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR x KQkq - 0 1',
      error: 'Invalid FEN',
    },
    { name: 'FEN without kings', input: '8/8/8/8/8/8/8/8 w - - 0 1', error: 'Invalid FEN' },
  ])('rejects $name', ({ input, error }) => {
    const result = parseAnalysisInput(input);
    expect(result.ok).toBe(false);
    expect(!result.ok && result.error).toContain(error);
  });

  it('loads a four-field FEN as the root position', () => {
    const result = parseAnalysisInput('4k3/8/8/8/8/8/4P3/4K3 b - -');
    expect(result.ok && result.value.kind).toBe('fen');
    expect(result.ok && result.value.state.tree.nodes.root!.fen).toBe(
      '4k3/8/8/8/8/8/4P3/4K3 b - - 0 1',
    );
  });
});

describe('Variation branching and navigation', () => {
  it('branches a side variation from a main-line position without changing the main line', () => {
    const game = play(createAnalysisState(), 'e4', 'e5', 'Nf3', 'Nc6');
    const atMove2 = navigate(navigate(game, 'prev'), 'prev'); // after 1... e5

    const branched = play(atMove2, 'Bc4', 'Nf6');

    expect(sans(branched.tree)).toEqual(['e4', 'e5', 'Nf3', 'Nc6']);
    expect(isOnMainLine(branched.tree, branched.currentId)).toBe(false);
    expect(
      branched.tree.nodes[atMove2.currentId]!.children.map(
        (id) => branched.tree.nodes[id]!.move?.san,
      ),
    ).toEqual(['Nf3', 'Bc4']);

    const back = returnToMainLine(branched);
    expect(back.currentId).toBe(atMove2.currentId);
    expect(navigate(back, 'next').tree.nodes[navigate(back, 'next').currentId]!.move?.san).toBe(
      'Nf3',
    );
  });

  it('reuses the existing node when the played move already exists', () => {
    const game = play(createAnalysisState(), 'e4', 'e5');
    const start = navigate(game, 'start');

    const replayed = play(start, 'e4');

    expect(replayed.tree).toBe(game.tree);
    expect(isOnMainLine(replayed.tree, replayed.currentId)).toBe(true);
  });

  it('steps with prev/next/start/end along the current line', () => {
    const game = play(createAnalysisState(), 'd4', 'd5', 'c4');
    const branchPoint = navigate(navigate(game, 'start'), 'next'); // after 1. d4
    const variation = play(branchPoint, 'Nf6', 'c4', 'e6'); // 1. d4 Nf6 2. c4 e6
    const afterD4 = returnToMainLine(variation);
    const atNf6 = navigate(navigate(variation, 'prev'), 'prev');
    const san = (s: AnalysisState) => s.tree.nodes[s.currentId]?.move?.san;

    // From the branch point, next/end follow the main line…
    expect(san(navigate(afterD4, 'next'))).toBe('d5');
    expect(san(navigate(afterD4, 'end'))).toBe('c4');
    expect(isOnMainLine(variation.tree, navigate(afterD4, 'end').currentId)).toBe(true);
    // …while inside the variation they follow the variation.
    expect(san(atNf6)).toBe('Nf6');
    expect(san(navigate(atNf6, 'end'))).toBe('e6');
    expect(san(navigate(atNf6, 'prev'))).toBe('d4');
    expect(navigate(atNf6, 'start').currentId).toBe('root');
    expect(navigate(navigate(atNf6, 'start'), 'prev').currentId).toBe('root');
  });
});

describe('Engine PV to SAN', () => {
  it('numbers moves from a Black-to-move position and stops at the first illegal move', () => {
    const fen = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';
    const moves = uciLineToSan(fen, ['e7e5', 'g1f3', 'b8c6', 'e1e3', 'a7a6']);
    expect(moves.map((m) => m.san)).toEqual(['e5', 'Nf3', 'Nc6']);
    expect(
      formatMoveSequence(
        fen,
        moves.map((m) => m.san),
      ),
    ).toBe('1... e5 2. Nf3 Nc6');
  });
});

import { validateFen } from 'chess.js';
import { STARTING_FEN } from '../domain';
import {
  createGameTree,
  moveNumberLabel,
  resolveMove,
  type AnalysisState,
  type GameTree,
  type MoveNode,
} from './gameTree';

export type ParseResult<T> = { ok: true; value: T } | { ok: false; error: string };

const RESULT_TOKENS = new Set(['1-0', '0-1', '1/2-1/2', '½-½', '*']);
const SUFFIX_NAGS: Record<string, number> = { '!': 1, '?': 2, '!!': 3, '??': 4, '!?': 5, '?!': 6 };
const FEN_SHAPE = /^[pnbrqkPNBRQK1-8]+(\/[pnbrqkPNBRQK1-8]+){7}(\s|$)/;

/** Validate a FEN string, returning a player-facing error for malformed input. */
export function parseFen(input: string): ParseResult<string> {
  const fen = input.trim().replace(/\s+/g, ' ');
  if (!fen) {
    return { ok: false, error: 'Invalid FEN: the input is empty.' };
  }
  const fields = fen.split(' ');
  // chess.js requires all six fields; accept the common 4-field form by filling the counters.
  const normalized = fields.length === 4 ? `${fen} 0 1` : fen;
  const check = validateFen(normalized);
  if (!check.ok) {
    return { ok: false, error: `Invalid FEN: ${check.error ?? 'unrecognised position.'}` };
  }
  return { ok: true, value: normalized };
}

type Token =
  | { kind: 'header'; key: string; value: string }
  | { kind: 'comment'; text: string }
  | { kind: 'nag'; value: number }
  | { kind: 'open' }
  | { kind: 'close' }
  | { kind: 'result'; value: string }
  | { kind: 'san'; text: string };

/** Largest PGN accepted for import (bytes of text). */
export const MAX_PGN_LENGTH = 512 * 1024;
/** Deepest nesting of side variations accepted. */
export const MAX_VARIATION_DEPTH = 32;

const HEADER_KEY = /\[\s*([A-Za-z0-9_]+)\s+"/y;
const WORD_DELIMITER = /[\s{}();[\]$]/;

/** Read a header tag starting at `start` (the "["), scanning the quoted value so it may contain "]". */
function readHeader(
  pgn: string,
  start: number,
): ParseResult<{ token: Extract<Token, { kind: 'header' }>; end: number }> {
  HEADER_KEY.lastIndex = start;
  const keyMatch = HEADER_KEY.exec(pgn);
  const lineEnd = pgn.indexOf('\n', start);
  const snippet = pgn.slice(start, lineEnd === -1 ? pgn.length : lineEnd).trim();
  if (!keyMatch) {
    return { ok: false, error: `Invalid PGN: malformed header tag ${snippet}.` };
  }
  let i = HEADER_KEY.lastIndex;
  let value = '';
  while (i < pgn.length && pgn[i] !== '"') {
    if (pgn[i] === '\\' && i + 1 < pgn.length) {
      value += pgn[i + 1];
      i += 2;
    } else {
      value += pgn[i];
      i++;
    }
  }
  if (i >= pgn.length) {
    return { ok: false, error: `Invalid PGN: malformed header tag ${snippet}.` };
  }
  i++; // closing quote
  while (i < pgn.length && /[ \t]/.test(pgn[i] as string)) i++;
  if (pgn[i] !== ']') {
    return { ok: false, error: 'Invalid PGN: a header tag is missing its closing "]".' };
  }
  return {
    ok: true,
    value: { token: { kind: 'header', key: keyMatch[1] as string, value }, end: i + 1 },
  };
}

function tokenize(pgn: string): ParseResult<Token[]> {
  const tokens: Token[] = [];
  let i = 0;
  while (i < pgn.length) {
    const ch = pgn[i] as string;
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (ch === '[') {
      const header = readHeader(pgn, i);
      if (!header.ok) {
        return header;
      }
      tokens.push(header.value.token);
      i = header.value.end;
      continue;
    }
    if (ch === '{') {
      const end = pgn.indexOf('}', i);
      if (end === -1) {
        return { ok: false, error: 'Invalid PGN: a comment is missing its closing "}".' };
      }
      tokens.push({ kind: 'comment', text: pgn.slice(i + 1, end).trim() });
      i = end + 1;
      continue;
    }
    if (ch === ';') {
      const end = pgn.indexOf('\n', i);
      const stop = end === -1 ? pgn.length : end;
      tokens.push({ kind: 'comment', text: pgn.slice(i + 1, stop).trim() });
      i = stop;
      continue;
    }
    if (ch === '(') {
      tokens.push({ kind: 'open' });
      i++;
      continue;
    }
    if (ch === ')') {
      tokens.push({ kind: 'close' });
      i++;
      continue;
    }
    if (ch === '$') {
      const nag = /^\$(\d+)/.exec(pgn.slice(i, i + 8));
      if (!nag) {
        return { ok: false, error: 'Invalid PGN: "$" must be followed by a NAG number.' };
      }
      tokens.push({ kind: 'nag', value: Number(nag[1]) });
      i += nag[0].length;
      continue;
    }
    // Read a whitespace/delimiter-terminated word.
    let end = i;
    while (end < pgn.length && !WORD_DELIMITER.test(pgn[end] as string)) {
      end++;
    }
    if (end === i) {
      // A delimiter that cannot start a token here, such as a stray "]" or "}".
      return { ok: false, error: `Invalid PGN: unexpected "${ch}".` };
    }
    const word = pgn.slice(i, end);
    i = end;

    if (RESULT_TOKENS.has(word)) {
      tokens.push({ kind: 'result', value: word === '½-½' ? '1/2-1/2' : word });
      continue;
    }
    // Strip a leading move number such as "12." or "12..." (possibly glued to the SAN: "12.Nf3").
    const san = word.replace(/^\d+\.+/, '');
    if (!san) {
      continue;
    }
    if (/^\d+$/.test(san)) {
      // Bare move number without dots, e.g. "1 e4".
      continue;
    }
    const suffix = /([!?]{1,2})$/.exec(san);
    if (suffix) {
      tokens.push({ kind: 'san', text: san.slice(0, -suffix[1]!.length) });
      const nag = SUFFIX_NAGS[suffix[1] as string];
      if (nag) tokens.push({ kind: 'nag', value: nag });
    } else {
      tokens.push({ kind: 'san', text: san });
    }
  }
  return { ok: true, value: tokens };
}

/**
 * Parse a PGN game, including headers, comments, NAGs and nested side variations (RAVs).
 * Only the first game of a multi-game PGN is read. Errors name the offending move.
 */
export function parsePgn(input: string): ParseResult<GameTree> {
  const pgn = input.replace(/^\uFEFF/, '').trim();
  if (!pgn) {
    return { ok: false, error: 'Invalid PGN: the input is empty.' };
  }
  if (pgn.length > MAX_PGN_LENGTH) {
    return { ok: false, error: 'Invalid PGN: the game is too large to import (512 KB maximum).' };
  }

  const tokenized = tokenize(pgn);
  if (!tokenized.ok) {
    return tokenized;
  }
  const tokens = tokenized.value;

  const headers: Record<string, string> = {};
  let index = 0;
  while (index < tokens.length && tokens[index]?.kind === 'header') {
    const token = tokens[index] as Extract<Token, { kind: 'header' }>;
    headers[token.key] = token.value;
    index++;
  }

  let startFen = STARTING_FEN;
  if (headers.FEN) {
    const fen = parseFen(headers.FEN);
    if (!fen.ok) {
      return {
        ok: false,
        error: `Invalid PGN: the FEN header is not valid (${fen.error.replace(/^Invalid FEN: /, '')})`,
      };
    }
    startFen = fen.value;
  }

  const base = createGameTree(startFen, headers);
  const nodes: Record<string, MoveNode> = { ...base.nodes };
  let nextId = base.nextId;
  let current = base.rootId;
  const variationStack: string[] = [];
  let sawMove = false;

  const node = (id: string) => nodes[id] as MoveNode;

  for (; index < tokens.length; index++) {
    const token = tokens[index] as Token;
    switch (token.kind) {
      case 'header':
        if (sawMove || variationStack.length > 0) {
          // A header after moves starts the next game in a multi-game PGN; stop here.
          index = tokens.length;
        } else {
          headers[token.key] = token.value;
        }
        break;
      case 'comment': {
        const target = node(current);
        nodes[current] = {
          ...target,
          comment: target.comment ? `${target.comment} ${token.text}` : token.text,
        };
        break;
      }
      case 'nag': {
        const target = node(current);
        if (target.move) {
          nodes[current] = { ...target, nags: [...(target.nags ?? []), token.value] };
        }
        break;
      }
      case 'open': {
        const parentId = node(current).parentId;
        if (!parentId) {
          return { ok: false, error: 'Invalid PGN: a variation "(" must follow a move.' };
        }
        if (variationStack.length >= MAX_VARIATION_DEPTH) {
          return {
            ok: false,
            error: `Invalid PGN: variations are nested deeper than ${MAX_VARIATION_DEPTH} levels.`,
          };
        }
        variationStack.push(current);
        current = parentId;
        break;
      }
      case 'close': {
        const resume = variationStack.pop();
        if (resume === undefined) {
          return { ok: false, error: 'Invalid PGN: unexpected ")" without a matching "(".' };
        }
        current = resume;
        break;
      }
      case 'result':
        if (variationStack.length === 0) {
          // Keep the game result for bare movetext that carries no Result header.
          if (!headers.Result && token.value !== '*') {
            headers.Result = token.value;
          }
          index = tokens.length;
        }
        break;
      case 'san': {
        const parent = node(current);
        const resolved = resolveMove(parent.fen, token.text);
        if (!resolved) {
          const label = moveNumberLabel(parent.ply + 1);
          return {
            ok: false,
            error: `Invalid PGN: "${token.text}" is not a legal move at ${label}`,
          };
        }
        const existing = parent.children.find((id) => nodes[id]?.move?.uci === resolved.move.uci);
        if (existing) {
          current = existing;
        } else {
          const id = `n${nextId++}`;
          nodes[id] = {
            id,
            parentId: parent.id,
            children: [],
            ply: parent.ply + 1,
            fen: resolved.fen,
            move: resolved.move,
          };
          nodes[parent.id] = { ...parent, children: [...parent.children, id] };
          current = id;
        }
        sawMove = true;
        break;
      }
    }
  }

  if (variationStack.length > 0) {
    return { ok: false, error: 'Invalid PGN: a variation "(" is missing its closing ")".' };
  }
  if (!sawMove && Object.keys(headers).length === 0) {
    return { ok: false, error: 'Invalid PGN: no moves or headers were found.' };
  }

  return { ok: true, value: { ...base, headers, nodes, nextId } };
}

export type AnalysisInputKind = 'fen' | 'pgn';

/**
 * Load pasted text into an AnalysisState. Text shaped like a FEN (eight ranks then a side to move)
 * is validated as FEN; anything else is parsed as PGN. The board starts at the root for PGN so the
 * player can step through the game, and at the given position for FEN.
 */
export function parseAnalysisInput(
  input: string,
): ParseResult<{ kind: AnalysisInputKind; state: AnalysisState }> {
  const text = input.trim();
  if (!text) {
    return { ok: false, error: 'Paste a PGN game or a FEN position to load it.' };
  }
  if (FEN_SHAPE.test(text) && !text.includes('\n')) {
    const fen = parseFen(text);
    if (!fen.ok) {
      return fen;
    }
    const tree = createGameTree(fen.value, { SetUp: '1', FEN: fen.value });
    return { ok: true, value: { kind: 'fen', state: { tree, currentId: tree.rootId } } };
  }
  const pgn = parsePgn(text);
  if (!pgn.ok) {
    return pgn;
  }
  return {
    ok: true,
    value: { kind: 'pgn', state: { tree: pgn.value, currentId: pgn.value.rootId } },
  };
}

import type { EngineLine, EngineScore, UciOptionValue } from './types';

export type SideToMove = 'w' | 'b';

export function sideToMoveFromFen(fen: string): SideToMove {
  return fen.trim().split(/\s+/)[1] === 'b' ? 'b' : 'w';
}

/**
 * Parse a UCI `info` line into an EngineLine with the score normalized to White's perspective.
 * Returns null for info lines that carry no usable evaluation (`currmove`, `string`, bound scores).
 */
export function parseUciInfo(line: string, sideToMove: SideToMove): EngineLine | null {
  const tokens = line.trim().split(/\s+/);
  if (tokens[0] !== 'info') {
    return null;
  }

  let depth: number | undefined;
  let seldepth: number | undefined;
  let nodes: number | undefined;
  let multipv = 1;
  let score: EngineScore | undefined;
  let pv: string[] = [];

  for (let i = 1; i < tokens.length; i++) {
    const token = tokens[i];
    switch (token) {
      case 'depth':
        depth = Number(tokens[++i]);
        break;
      case 'seldepth':
        seldepth = Number(tokens[++i]);
        break;
      case 'nodes':
        nodes = Number(tokens[++i]);
        break;
      case 'multipv':
        multipv = Number(tokens[++i]);
        break;
      case 'score': {
        const kind = tokens[++i];
        const raw = Number(tokens[++i]);
        const next = tokens[i + 1];
        if (next === 'lowerbound' || next === 'upperbound') {
          // Aspiration-window bound, not a real evaluation.
          return null;
        }
        if ((kind !== 'cp' && kind !== 'mate') || !Number.isFinite(raw)) {
          return null;
        }
        const value = sideToMove === 'b' && raw !== 0 ? -raw : raw;
        score = { type: kind, value };
        break;
      }
      case 'pv':
        pv = tokens.slice(i + 1);
        i = tokens.length;
        break;
      case 'string':
        return null;
      default:
        break;
    }
  }

  if (depth === undefined || !Number.isFinite(depth) || !score || !Number.isFinite(multipv)) {
    return null;
  }

  return {
    multipv,
    depth,
    ...(seldepth !== undefined ? { seldepth } : {}),
    ...(nodes !== undefined ? { nodes } : {}),
    score,
    pv,
  };
}

/** Parse `bestmove e2e4 [ponder e7e5]`. `bestmove (none)` yields `bestMove: null`. */
export function parseBestMove(
  line: string,
): { bestMove: string | null; ponder: string | null } | null {
  const tokens = line.trim().split(/\s+/);
  if (tokens[0] !== 'bestmove') {
    return null;
  }
  const move = tokens[1];
  const bestMove = move && move !== '(none)' && move !== '0000' ? move : null;
  const ponderIndex = tokens.indexOf('ponder');
  const ponder = ponderIndex > 0 ? (tokens[ponderIndex + 1] ?? null) : null;
  return { bestMove, ponder };
}

export function formatSetOption(name: string, value: UciOptionValue): string {
  return `setoption name ${name} value ${String(value)}`;
}

export function buildGoCommand(options: { depth?: number; movetime?: number }): string {
  const parts = ['go'];
  if (options.depth !== undefined) {
    parts.push('depth', String(Math.max(1, Math.floor(options.depth))));
  }
  if (options.movetime !== undefined) {
    parts.push('movetime', String(Math.max(1, Math.floor(options.movetime))));
  }
  return parts.join(' ');
}

/**
 * Merge a new info line into the per-rank map and return the lines best first, capped at `multiPv`.
 * A shallower line never replaces a deeper one already recorded at the same rank. Deeper lines come
 * before stale shallower ones, then engine rank decides. A first move listed at several ranks keeps
 * only its first such line; `multipv` is renumbered to match the result.
 */
export function upsertLine(
  lines: Map<number, EngineLine>,
  line: EngineLine,
  multiPv: number,
): EngineLine[] {
  const existing = lines.get(line.multipv);
  if (line.multipv <= multiPv && (!existing || line.depth >= existing.depth)) {
    lines.set(line.multipv, line);
  }
  const seenMoves = new Set<string>();
  return [...lines.values()]
    .sort((a, b) => b.depth - a.depth || a.multipv - b.multipv)
    .filter((sorted) => {
      const move = sorted.pv[0];
      if (!move) return true;
      if (seenMoves.has(move)) return false;
      seenMoves.add(move);
      return true;
    })
    .map((sorted, index) =>
      sorted.multipv === index + 1 ? sorted : { ...sorted, multipv: index + 1 },
    );
}

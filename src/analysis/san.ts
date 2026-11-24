import { Chess } from 'chess.js';
import { plyFromFen } from './gameTree';

export interface SanMove {
  san: string;
  uci: string;
}

/**
 * Convert a UCI principal variation into SAN from `fen`. Stops at the first move that is
 * illegal in the position (engine output can race a position change), so the result is
 * always a legal prefix of the PV.
 */
export function uciLineToSan(fen: string, pv: readonly string[], maxMoves = pv.length): SanMove[] {
  const moves: SanMove[] = [];
  let chess: Chess;
  try {
    chess = new Chess(fen);
  } catch {
    return moves;
  }
  for (const uci of pv.slice(0, maxMoves)) {
    if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci)) {
      break;
    }
    try {
      const played = chess.move({
        from: uci.slice(0, 2),
        to: uci.slice(2, 4),
        ...(uci.length === 5 ? { promotion: uci[4] } : {}),
      });
      moves.push({ san: played.san, uci });
    } catch {
      break;
    }
  }
  return moves;
}

/** Render SAN moves with move numbers from `fen`'s turn: `12. Nf3 Nc6 13. Bb5` or `12... Nc6 13. Bb5`. */
export function formatMoveSequence(fen: string, sans: readonly string[]): string {
  const startPly = plyFromFen(fen);
  return sans
    .map((san, index) => {
      const ply = startPly + index;
      const number = Math.floor(ply / 2) + 1;
      const whiteToMove = ply % 2 === 0;
      if (whiteToMove) {
        return `${number}. ${san}`;
      }
      return index === 0 ? `${number}... ${san}` : san;
    })
    .join(' ');
}

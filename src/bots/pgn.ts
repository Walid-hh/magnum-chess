import { Chess } from 'chess.js';

/** PGN for a SAN move sequence from `startFen`, used to hand a position plus its history to the Bots workspace. */
export function movesToPgn(startFen: string, sans: readonly string[]): string {
  // chess.js adds SetUp/FEN headers itself for a non-standard start position.
  const chess = new Chess(startFen);
  for (const san of sans) chess.move(san);
  return chess.pgn();
}

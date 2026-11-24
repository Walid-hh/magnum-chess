import type { GameReviewRecord } from '../../domain';

/** 1. e4 f6? 2. d4 g5?? — one Black Mistake (ply 2) and one Black Blunder (ply 4). */
export function blackMistakesReview(overrides: Partial<GameReviewRecord> = {}): GameReviewRecord {
  return {
    id: 'ann-ben',
    title: 'Ann vs Ben',
    pgn: '[White "Ann"]\n[Black "Ben"]\n\n1. e4 f6 2. d4 g5 *',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    opening: 'A00 Barnes Defence',
    whiteAccuracy: 92.4,
    blackAccuracy: 41.7,
    moves: [
      {
        ply: 1,
        san: 'e4',
        uci: 'e2e4',
        fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1',
        classification: 'Book',
        evalCp: 30,
        mateIn: null,
      },
      {
        ply: 2,
        san: 'f6',
        uci: 'f7f6',
        fen: 'rnbqkbnr/ppppp1pp/5p2/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2',
        classification: 'Mistake',
        evalCp: 120,
        mateIn: null,
        bestMoveUci: 'e7e5',
        bestMoveSan: 'e5',
      },
      {
        ply: 3,
        san: 'd4',
        uci: 'd2d4',
        fen: 'rnbqkbnr/ppppp1pp/5p2/8/3PP3/8/PPP2PPP/RNBQKBNR b KQkq - 0 2',
        classification: 'Best',
        evalCp: 120,
        mateIn: null,
      },
      {
        ply: 4,
        san: 'g5',
        uci: 'g7g5',
        fen: 'rnbqkbnr/ppppp2p/5p2/6p1/3PP3/8/PPP2PPP/RNBQKBNR w KQkq - 0 3',
        classification: 'Blunder',
        evalCp: null,
        mateIn: 1,
        bestMoveUci: 'e7e6',
        bestMoveSan: 'e6',
      },
    ],
    retryCompletedPlies: [],
    ...overrides,
  };
}

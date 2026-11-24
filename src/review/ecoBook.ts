import { Chess } from 'chess.js';
import { STARTING_FEN } from '../domain';

export interface EcoOpening {
  eco: string;
  name: string;
  /** Main-line theory in SAN from the standard starting position. */
  moves: string;
}

/**
 * Compact curated ECO table. Generic entries come before specific ones so a position shared by
 * several lines is named after the broadest opening that reaches it, and deeper positions after
 * the specific variation. Covers every Opening Course in the Opening Catalog plus the most common
 * other openings.
 */
export const ECO_OPENINGS: readonly EcoOpening[] = [
  // Generic first moves
  { eco: 'B00', name: "King's Pawn Opening", moves: 'e4' },
  { eco: 'A40', name: "Queen's Pawn Opening", moves: 'd4' },
  { eco: 'A10', name: 'English Opening', moves: 'c4' },
  { eco: 'A04', name: 'Réti Opening', moves: 'Nf3' },
  { eco: 'C20', name: "King's Pawn Game", moves: 'e4 e5' },
  { eco: 'C40', name: "King's Knight Opening", moves: 'e4 e5 Nf3' },
  { eco: 'C44', name: "King's Knight Opening", moves: 'e4 e5 Nf3 Nc6' },
  { eco: 'D00', name: "Queen's Pawn Game", moves: 'd4 d5' },
  { eco: 'A45', name: 'Indian Defense', moves: 'd4 Nf6' },
  { eco: 'E00', name: 'Indian Defense', moves: 'd4 Nf6 c4 e6' },

  // Opening Catalog — White
  { eco: 'C50', name: 'Italian Game', moves: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O Re1 a6' },
  { eco: 'C50', name: 'Italian Game', moves: 'e4 e5 Nf3 Nc6 Bc4 Bc5 d3 Nf6 c3 d6 O-O O-O' },
  { eco: 'C54', name: 'Italian Game', moves: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4 cxd4 Bb4+ Bd2' },
  {
    eco: 'C55',
    name: 'Italian Game: Two Knights Defense',
    moves: 'e4 e5 Nf3 Nc6 Bc4 Nf6 d3 Bc5 c3 d6 O-O O-O',
  },
  {
    eco: 'C57',
    name: 'Italian Game: Two Knights Defense',
    moves: 'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Na5 Bb5+ c6 dxc6 bxc6 Be2 h6 Nf3 e4 Ne5',
  },
  { eco: 'C51', name: 'Evans Gambit', moves: 'e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3 Ba5 d4 exd4 O-O' },
  {
    eco: 'C51',
    name: 'Evans Gambit',
    moves: 'e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3 Be7 d4 Na5 Be2 exd4 Qxd4',
  },
  { eco: 'C44', name: 'Danish Gambit', moves: 'e4 e5 d4 exd4 c3 dxc3 Bc4 cxb2 Bxb2 d5 Bxd5 Nf6' },
  { eco: 'C44', name: 'Danish Gambit', moves: 'e4 e5 d4 exd4 c3 d5 exd5 Qxd5 cxd4 Nc6 Nf3' },
  { eco: 'C25', name: 'Vienna Game', moves: 'e4 e5 Nc3 Nc6 Bc4 Nf6 d3' },
  { eco: 'C29', name: 'Vienna Gambit', moves: 'e4 e5 Nc3 Nf6 f4 d5 fxe5 Nxe4 Nf3 Be7 d4 O-O Bd3' },
  { eco: 'C25', name: 'Vienna Gambit', moves: 'e4 e5 Nc3 Nc6 f4 exf4 Nf3 g5 h4 g4 Ng5' },
  {
    eco: 'D02',
    name: 'London System',
    moves: 'd4 d5 Bf4 Nf6 e3 e6 Nf3 c5 c3 Nc6 Nbd2 Bd6 Bg3 O-O Bd3',
  },
  { eco: 'D02', name: 'London System', moves: 'd4 d5 Nf3 Nf6 Bf4 c5 e3 Nc6 c3 Qb6 Qb3' },
  { eco: 'A48', name: 'London System', moves: 'd4 Nf6 Bf4 g6 e3 Bg7 Nf3 O-O Be2 d6 h3' },
  { eco: 'A46', name: 'London System', moves: 'd4 Nf6 Nf3 e6 Bf4 c5 e3 Nc6 c3 d5 Nbd2' },
  { eco: 'D06', name: "Queen's Gambit", moves: 'd4 d5 c4' },
  {
    eco: 'D37',
    name: "Queen's Gambit Declined",
    moves: 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 Nbd7 Rc1 c6 Bd3 dxc4 Bxc4',
  },
  {
    eco: 'D37',
    name: "Queen's Gambit Declined",
    moves: 'd4 d5 c4 e6 Nc3 Nf6 Nf3 Be7 Bf4 O-O e3 c5 dxc5 Bxc5',
  },
  {
    eco: 'D35',
    name: "Queen's Gambit Declined: Exchange Variation",
    moves: 'd4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 Bg5 Be7 e3 c6 Bd3 O-O Qc2 Nbd7',
  },
  {
    eco: 'D34',
    name: "Queen's Gambit Declined: Tarrasch Defense",
    moves: 'd4 d5 c4 e6 Nc3 c5 cxd5 exd5 Nf3 Nc6 g3 Nf6 Bg2 Be7 O-O O-O',
  },
  {
    eco: 'D27',
    name: "Queen's Gambit Accepted",
    moves: 'd4 d5 c4 dxc4 Nf3 Nf6 e3 e6 Bxc4 c5 O-O a6',
  },
  { eco: 'D20', name: "Queen's Gambit Accepted", moves: 'd4 d5 c4 dxc4 e4 e5 Nf3 exd4 Bxc4' },
  {
    eco: 'D15',
    name: 'Slav Defense',
    moves: 'd4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5 e3 e6 Bxc4 Bb4 O-O',
  },
  {
    eco: 'D45',
    name: 'Semi-Slav Defense',
    moves: 'd4 d5 c4 c6 Nf3 Nf6 Nc3 e6 e3 Nbd7 Bd3 dxc4 Bxc4 b5 Bd3',
  },
  {
    eco: 'C78',
    name: 'Ruy Lopez',
    moves: 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3',
  },
  {
    eco: 'C84',
    name: 'Ruy Lopez: Closed',
    moves: 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 O-O c3 d5 exd5 Nxd5',
  },
  {
    eco: 'C67',
    name: 'Ruy Lopez: Berlin Defense',
    moves: 'e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Nxe4 d4 Nd6 Bxc6 dxc6 dxe5 Nf5 Qxd8+ Kxd8',
  },
  {
    eco: 'C68',
    name: 'Ruy Lopez: Exchange Variation',
    moves: 'e4 e5 Nf3 Nc6 Bb5 a6 Bxc6 dxc6 O-O f6 d4',
  },
  {
    eco: 'E04',
    name: 'Catalan Opening',
    moves: 'd4 Nf6 c4 e6 g3 d5 Bg2 Be7 Nf3 O-O O-O dxc4 Qc2 a6 Qxc4 b5 Qc2 Bb7',
  },
  {
    eco: 'E06',
    name: 'Catalan Opening',
    moves: 'd4 Nf6 c4 e6 Nf3 d5 g3 Be7 Bg2 O-O O-O c6 Qc2 Nbd7',
  },
  { eco: 'E01', name: 'Catalan Opening', moves: 'd4 Nf6 c4 e6 g3 d5 Bg2 dxc4 Nf3 c5 O-O Nc6 Qa4' },

  // Opening Catalog — Black
  { eco: 'B12', name: 'Caro-Kann Defense', moves: 'e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 c5 Be3' },
  {
    eco: 'B18',
    name: 'Caro-Kann Defense',
    moves: 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6 Nf3 Nd7 h5 Bh7 Bd3 Bxd3 Qxd3',
  },
  {
    eco: 'B13',
    name: 'Caro-Kann Defense: Exchange Variation',
    moves: 'e4 c6 d4 d5 exd5 cxd5 Bd3 Nc6 c3 Nf6 Bf4 Bg4 Qb3',
  },
  { eco: 'B10', name: 'Caro-Kann Defense', moves: 'e4 c6 Nc3 d5 Nf3 Bg4 h3 Bxf3 Qxf3' },
  {
    eco: 'B01',
    name: 'Scandinavian Defense',
    moves: 'e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6 Nf3 c6 Bc4 Bf5 Bd2 e6',
  },
  { eco: 'B01', name: 'Scandinavian Defense', moves: 'e4 d5 exd5 Qxd5 Nc3 Qd6 d4 Nf6 Nf3 a6 g3' },
  { eco: 'B01', name: 'Scandinavian Defense', moves: 'e4 d5 exd5 Nf6 d4 Nxd5 Nf3 g6 c4 Nb6' },
  {
    eco: 'C11',
    name: 'French Defense',
    moves: 'e4 e6 d4 d5 Nc3 Nf6 Bg5 Be7 e5 Nfd7 Bxe7 Qxe7 f4 O-O Nf3 c5',
  },
  { eco: 'C11', name: 'French Defense', moves: 'e4 e6 d4 d5 Nc3 Nf6 e5 Nfd7 f4 c5 Nf3 Nc6 Be3' },
  {
    eco: 'C18',
    name: 'French Defense: Winawer Variation',
    moves: 'e4 e6 d4 d5 Nc3 Bb4 e5 c5 a3 Bxc3+ bxc3 Ne7 Qg4',
  },
  {
    eco: 'C02',
    name: 'French Defense: Advance Variation',
    moves: 'e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6 a3',
  },
  {
    eco: 'C07',
    name: 'French Defense: Tarrasch Variation',
    moves: 'e4 e6 d4 d5 Nd2 c5 exd5 exd5 Ngf3 Nc6 Bb5',
  },
  {
    eco: 'C01',
    name: 'French Defense: Exchange Variation',
    moves: 'e4 e6 d4 d5 exd5 exd5 Bd3 Nc6 c3 Bd6',
  },
  { eco: 'B20', name: 'Sicilian Defense', moves: 'e4 c5' },
  { eco: 'B50', name: 'Sicilian Defense', moves: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3' },
  {
    eco: 'B90',
    name: 'Sicilian Defense: Najdorf Variation',
    moves: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5 Nb3 Be6 f3 Be7 Qd2 O-O O-O-O Nbd7',
  },
  {
    eco: 'B96',
    name: 'Sicilian Defense: Najdorf Variation',
    moves: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5 e6 f4 Be7 Qf3 Qc7 O-O-O Nbd7',
  },
  {
    eco: 'B92',
    name: 'Sicilian Defense: Najdorf Variation',
    moves: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be2 e5 Nb3 Be7 O-O O-O',
  },
  {
    eco: 'B76',
    name: 'Sicilian Defense: Dragon Variation',
    moves: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3 Bg7 f3 O-O Qd2 Nc6 Bc4 Bd7 O-O-O Rc8 Bb3',
  },
  {
    eco: 'B70',
    name: 'Sicilian Defense: Dragon Variation',
    moves: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be2 Bg7 O-O O-O Be3 Nc6',
  },
  {
    eco: 'B33',
    name: 'Sicilian Defense: Sveshnikov Variation',
    moves: 'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 e5 Ndb5 d6 Bg5 a6 Na3 b5',
  },
  {
    eco: 'B48',
    name: 'Sicilian Defense: Taimanov Variation',
    moves: 'e4 c5 Nf3 e6 d4 cxd4 Nxd4 Nc6 Nc3 Qc7 Be3 a6',
  },
  {
    eco: 'B41',
    name: 'Sicilian Defense: Kan Variation',
    moves: 'e4 c5 Nf3 e6 d4 cxd4 Nxd4 a6 Bd3 Nf6 O-O',
  },
  {
    eco: 'B22',
    name: 'Sicilian Defense: Alapin Variation',
    moves: 'e4 c5 c3 Nf6 e5 Nd5 d4 cxd4 Nf3 Nc6 cxd4',
  },
  {
    eco: 'B21',
    name: 'Sicilian Defense: Smith-Morra Gambit',
    moves: 'e4 c5 d4 cxd4 c3 dxc3 Nxc3 Nc6 Nf3 d6 Bc4 e6 O-O Nf6',
  },
  { eco: 'B23', name: 'Sicilian Defense: Closed', moves: 'e4 c5 Nc3 Nc6 g3 g6 Bg2 Bg7 d3 d6' },
  {
    eco: 'B31',
    name: 'Sicilian Defense: Rossolimo Variation',
    moves: 'e4 c5 Nf3 Nc6 Bb5 g6 O-O Bg7 Re1 Nf6',
  },
  {
    eco: 'B52',
    name: 'Sicilian Defense: Moscow Variation',
    moves: 'e4 c5 Nf3 d6 Bb5+ Bd7 Bxd7+ Qxd7 O-O',
  },
  {
    eco: 'E92',
    name: "King's Indian Defense",
    moves: 'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6 d5 Ne7 Ne1 Nd7',
  },
  {
    eco: 'E81',
    name: "King's Indian Defense: Sämisch Variation",
    moves: 'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 f3 O-O Be3 e5 d5',
  },
  {
    eco: 'E62',
    name: "King's Indian Defense: Fianchetto Variation",
    moves: 'd4 Nf6 c4 g6 Nf3 Bg7 g3 O-O Bg2 d6 O-O Nbd7 Nc3 e5',
  },

  // Other common openings
  { eco: 'C42', name: 'Petrov Defense', moves: 'e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4 d4 d5 Bd3' },
  {
    eco: 'C45',
    name: 'Scotch Game',
    moves: 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6 e5 Qe7 Qe2 Nd5 c4',
  },
  { eco: 'C49', name: 'Four Knights Game', moves: 'e4 e5 Nf3 Nc6 Nc3 Nf6 Bb5 Bb4 O-O O-O d3 d6' },
  { eco: 'C41', name: 'Philidor Defense', moves: 'e4 e5 Nf3 d6 d4 Nf6 Nc3 Nbd7' },
  { eco: 'C33', name: "King's Gambit Accepted", moves: 'e4 e5 f4 exf4 Nf3 g5 h4 g4 Ne5' },
  { eco: 'C30', name: "King's Gambit Declined", moves: 'e4 e5 f4 Bc5 Nf3 d6 c3' },
  { eco: 'B07', name: 'Pirc Defense', moves: 'e4 d6 d4 Nf6 Nc3 g6 f4 Bg7 Nf3 O-O' },
  { eco: 'B06', name: 'Modern Defense', moves: 'e4 g6 d4 Bg7 Nc3 d6' },
  { eco: 'B04', name: 'Alekhine Defense', moves: 'e4 Nf6 e5 Nd5 d4 d6 Nf3 Bg4 Be2 e6' },
  {
    eco: 'E32',
    name: 'Nimzo-Indian Defense',
    moves: 'd4 Nf6 c4 e6 Nc3 Bb4 Qc2 O-O a3 Bxc3+ Qxc3 d5',
  },
  {
    eco: 'E46',
    name: 'Nimzo-Indian Defense',
    moves: 'd4 Nf6 c4 e6 Nc3 Bb4 e3 O-O Bd3 d5 Nf3 c5 O-O',
  },
  {
    eco: 'E15',
    name: "Queen's Indian Defense",
    moves: 'd4 Nf6 c4 e6 Nf3 b6 g3 Ba6 b3 Bb4+ Bd2 Be7',
  },
  {
    eco: 'D85',
    name: 'Grünfeld Defense',
    moves: 'd4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4 Nxc3 bxc3 Bg7 Nf3 c5 Be3',
  },
  {
    eco: 'A70',
    name: 'Benoni Defense',
    moves: 'd4 Nf6 c4 c5 d5 e6 Nc3 exd5 cxd5 d6 e4 g6 Nf3 Bg7',
  },
  { eco: 'A58', name: 'Benko Gambit', moves: 'd4 Nf6 c4 c5 d5 b5 cxb5 a6 bxa6 Bxa6 Nc3 d6' },
  { eco: 'A87', name: 'Dutch Defense', moves: 'd4 f5 g3 Nf6 Bg2 e6 Nf3 Be7 O-O O-O c4 d6' },
  { eco: 'A45', name: 'Trompowsky Attack', moves: 'd4 Nf6 Bg5 Ne4 Bf4 c5 f3 Qa5+ c3 Nf6' },
  { eco: 'A29', name: 'English Opening', moves: 'c4 e5 Nc3 Nf6 Nf3 Nc6 g3 d5 cxd5 Nxd5 Bg2 Nb6' },
  {
    eco: 'A36',
    name: 'English Opening: Symmetrical Variation',
    moves: 'c4 c5 Nc3 Nc6 g3 g6 Bg2 Bg7',
  },
  { eco: 'A13', name: 'English Opening', moves: 'c4 e6 Nc3 d5 d4 Nf6' },
  { eco: 'A09', name: 'Réti Opening', moves: 'Nf3 d5 c4 e6 g3 Nf6 Bg2 Be7 O-O O-O' },
  { eco: 'A07', name: "King's Indian Attack", moves: 'Nf3 Nf6 g3 g6 Bg2 Bg7 O-O O-O d3 d6' },
  { eco: 'A03', name: "Bird's Opening", moves: 'f4 d5 Nf3 Nf6 e3 g6' },
];

let index: Map<string, EcoOpening> | null = null;

/** Placement, side to move, castling and en-passant: the parts of a FEN that define a book position. */
function positionKey(fen: string): string {
  return fen.trim().split(/\s+/).slice(0, 4).join(' ');
}

/** Every position reached by the ECO table, mapped to the first (broadest) opening that reaches it. */
function buildIndex(): Map<string, EcoOpening> {
  const positions = new Map<string, EcoOpening>();
  for (const opening of ECO_OPENINGS) {
    const chess = new Chess(STARTING_FEN);
    for (const san of opening.moves.split(/\s+/)) {
      chess.move(san);
      const key = positionKey(chess.fen());
      if (!positions.has(key)) positions.set(key, opening);
    }
  }
  return positions;
}

function getIndex(): Map<string, EcoOpening> {
  index ??= buildIndex();
  return index;
}

/**
 * True when `fen` is a position of ECO opening theory. Matching positions rather than move
 * sequences means transpositions (1. Nf3 d5 2. d4 = 1. d4 d5 2. Nf3) stay in book.
 */
export function isBookPosition(fen: string): boolean {
  return getIndex().has(positionKey(fen));
}

/** The ECO opening of the deepest book position among `fens` (positions in game order), if any. */
export function identifyOpening(fens: readonly string[]): EcoOpening | null {
  const positions = getIndex();
  let found: EcoOpening | null = null;
  for (const fen of fens) {
    const opening = positions.get(positionKey(fen));
    if (opening) found = opening;
  }
  return found;
}

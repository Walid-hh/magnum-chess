import { modelGameMoves, step } from '../../authoring';
import type { OpeningCourse } from '../../types';

const dragonStart = [
  step('e4', 'White claims the centre.', 'e2e4'),
  step('c5', 'The Sicilian: Black fights for d4 from the side.', 'c7c5 c5d4:b', 'd4'),
  step('Nf3', 'White prepares d4.', 'g1f3 f3d4'),
  step('d6', 'Black controls e5 and frees the c8 bishop.', 'd7d6'),
  step('d4', 'White opens the centre.', 'd2d4'),
  step('cxd4', 'Black trades a wing pawn for a centre pawn.', 'c5d4'),
  step('Nxd4', 'White recaptures with a centralised knight.', 'f3d4'),
  step('Nf6', 'Black attacks e4 with tempo.', 'g8f6 f6e4:r'),
  step('Nc3', 'White defends e4.', 'b1c3'),
  step(
    'g6',
    'The Dragon: the bishop will go to g7 and breathe fire down the long diagonal.',
    'g7g6 f8g7:b',
    'g7',
  ),
];

const yugoslavStart = [
  ...dragonStart,
  step('Be3', 'White prepares Qd2 and long castling.', 'c1e3'),
  step('Bg7', 'The Dragon bishop takes the long diagonal.', 'f8g7 g7a1:b', 'd4'),
  step('f3', 'The Yugoslav Attack: f3 stops …Ng4 and supports g4.', 'f2f3 g2g4:r', 'g4'),
  step('O-O', 'Black castles into the coming storm, relying on fast counterplay.', 'e8g8'),
  step('Qd2', 'White prepares Bh6 to trade off the Dragon bishop.', 'd1d2 e3h6:r', 'h6:r'),
  step('Nc6', 'Black develops and pressures d4.', 'b8c6 c6d4:r'),
];

export const sicilianDragon: OpeningCourse = {
  id: 'sicilian-dragon',
  name: 'Sicilian Dragon',
  side: 'black',
  skillLevel: 'Advanced',
  eco: 'B70–B79',
  tagline: 'Fianchetto the Dragon bishop, open the c-file, and race White on the queenside.',
  plan: {
    summary:
      'Black fianchettoes the dark-squared bishop on g7, where it bears down the long diagonal toward White’s queenside. Against the Yugoslav Attack (opposite-side castling) Black races: …Rc8, …Ne5–c4, …Qa5 and the thematic exchange sacrifice …Rxc3 to rip open White’s king, while defending the g7 bishop against Bh6.',
    strategicGoals: [
      'Keep the g7 bishop: it is both the best attacker and the best defender.',
      'Use the half-open c-file: …Rc8, …Ne5–c4 and …Qa5.',
      'Sacrifice the exchange on c3 when it shatters White’s king cover.',
      'In quiet lines, strike in the centre with …d5 to free the position.',
    ],
    pawnStructure:
      'The Sicilian structure: Black’s c-pawn is traded for White’s d-pawn, giving Black a half-open c-file and a pawn majority in the centre (d6/e7). The g6 pawn is a target for White’s h4–h5 lever.',
    keyIdeas: [
      '…Rxc3! — the exchange sacrifice that wrecks White’s queenside.',
      '…Ne5–c4 trades White’s attacking bishop on e3 or b3.',
      '…h5 (the Soltis Variation) slows White’s h-pawn storm.',
      'If White plays Bh6, meet it with …Bxh6 or keep the bishop with …Bh8 only when forced.',
    ],
  },
  lines: [
    {
      id: 'yugoslav-soltis',
      name: 'Yugoslav Attack: Soltis Variation',
      summary: 'Against 9.Bc4 Black brings the knight to e5 and stops the h-pawn with …h5.',
      moves: [
        ...yugoslavStart,
        step('Bc4', 'White aims the bishop at f7 and keeps it off …d5.', 'f1c4 c4f7:r'),
        step('Bd7', 'Black connects the rooks and prepares …Rc8.', 'c8d7'),
        step('O-O-O', 'White castles long — opposite-side castling means a race.', 'e1c1'),
        step('Rc8', 'The rook takes the half-open c-file and hits c4.', 'a8c8 c8c4:r'),
        step('Bb3', 'The bishop retreats to safety.', 'c4b3'),
        step('Ne5', 'The knight eyes c4 to trade White’s bishop.', 'c6e5 e5c4:b', 'c4'),
        step('h4', 'White starts the h-pawn storm.', 'h2h4 h4h5:r'),
        step('h5', 'The Soltis: Black stops h4–h5 in its tracks.', 'h7h5', 'h5 g4'),
        step('Bg5', 'White pressures f6 and e7.', 'e3g5 g5f6:r'),
        step(
          'Rc5',
          'The rook swings to c5, ready to defend along the fifth rank or sacrifice on c3.',
          'c8c5 c5g5:r c5c3:r',
          'c3',
        ),
        step('Kb1', 'White tucks the king away.', 'c1b1'),
        step('Re8', 'Black prepares …Bh6 or …Qa5 while keeping e7 protected.', 'f8e8 c5c3:b'),
      ],
    },
    {
      id: 'yugoslav-d5',
      name: 'Yugoslav Attack: 9.O-O-O d5',
      summary: 'Against immediate long castling Black strikes in the centre with a pawn offer.',
      moves: [
        ...yugoslavStart,
        step('O-O-O', 'White castles long immediately.', 'e1c1'),
        step(
          'd5',
          'The central break: Black opens lines toward White’s king before the kingside attack lands.',
          'd6d5 d5e4:r',
          'd5',
        ),
        step('exd5', 'White takes the pawn.', 'e4d5'),
        step('Nxd5', 'Black recaptures, opening the g7 bishop’s diagonal.', 'f6d5 g7b2:r'),
        step('Nxc6', 'White trades knights.', 'd4c6'),
        step('bxc6', 'Black recaptures toward the centre; the b-file opens.', 'b7c6 b8b2:b'),
        step('Bd4', 'White blocks the long diagonal.', 'e3d4', 'd4'),
        step('e5', 'Black kicks the blocker.', 'e7e5 e5d4:r'),
        step('Bc5', 'The bishop escapes with pressure on f8.', 'd4c5 c5f8:r'),
        step(
          'Be6',
          'Black ignores the exchange offer and develops with a strong centre.',
          'c8e6',
          'd5 e5',
        ),
      ],
    },
    {
      id: 'classical-dragon',
      name: 'Classical Dragon',
      summary: 'Against 6.Be2 and kingside castling Black develops and prepares …d5.',
      moves: [
        ...dragonStart,
        step('Be2', 'The quiet Classical: White castles short.', 'f1e2'),
        step('Bg7', 'The Dragon bishop takes the long diagonal.', 'f8g7'),
        step('O-O', 'White castles.', 'e1g1'),
        step('O-O', 'Black castles.', 'e8g8'),
        step('Be3', 'White develops.', 'c1e3'),
        step('Nc6', 'Black develops and pressures d4.', 'b8c6 c6d4:r'),
        step('Nb3', 'The knight steps back to avoid trades.', 'd4b3'),
        step('Be6', 'Black prepares …d5 and …Rc8.', 'c8e6 d6d5:b'),
        step('f4', 'White gains kingside space.', 'f2f4'),
        step(
          'Qc8',
          'Black eyes c4 and g4 and prepares …Bg4 to trade White’s good bishop.',
          'd8c8 e6c4:b',
          'c4',
        ),
      ],
    },
    {
      id: 'levenfish',
      name: 'Levenfish Variation',
      summary: 'Against 6.f4 Black blocks the e-file pressure and develops with …Nbd7–c5.',
      moves: [
        ...dragonStart,
        step('f4', 'The Levenfish: White threatens e5 at once.', 'f2f4 e4e5:r'),
        step('Nbd7', 'Black covers e5 with the knight.', 'b8d7 d7e5:b', 'e5'),
        step('Nf3', 'White adds support for e5.', 'd4f3'),
        step('Bg7', 'The Dragon bishop takes the long diagonal.', 'f8g7'),
        step('Bd3', 'White defends e4.', 'f1d3'),
        step('O-O', 'Black castles.', 'e8g8'),
        step('O-O', 'White castles.', 'e1g1'),
        step(
          'Nc5',
          'The knight targets e4 and the d3 bishop — Black has comfortable play.',
          'd7c5 c5d3:r c5e4:r',
        ),
      ],
    },
  ],
  modelGame: {
    title: 'Dragon miniature: the exchange sacrifice on c3',
    white: 'White',
    black: 'Black',
    year: null,
    event: 'Instructive miniature composed for Magnum-Chess (not a historical game)',
    result: '0-1',
    summary:
      'A short composed game showing the Dragon’s queenside race in the Yugoslav Attack: …Ne5–c4 trades White’s attacking bishop, …Qa5 and …Rxc3 rip open the long-castled king, and White’s slow h-pawn capture allows a queen mate on a1. It is labelled as composed because no historical Dragon score could be verified for this course.',
    moves: modelGameMoves(
      '1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be3 Bg7 7.f3 O-O 8.Qd2 Nc6 9.Bc4 Bd7 10.O-O-O Rc8 11.Bb3 Ne5 12.g4 Nc4 13.Bxc4 Rxc4 14.h4 Qa5 15.h5 Rxc3 16.bxc3 Qxa2 17.hxg6 Qa1#',
      {
        '7.': ['The Yugoslav Attack: f3, Qd2 and long castling.', 'f2f3 g2g4:r'],
        '10...': ['…Rc8 takes the half-open c-file at once.', 'a8c8 c8c3:r'],
        '12...': ['…Nc4 forces the trade of White’s most dangerous attacker.', 'e5c4 c4b3:r'],
        '14...': ['…Qa5 joins the attack, eyeing a2 and c3.', 'd8a5 a5a2:r a5c3:r'],
        '15...': [
          '…Rxc3! The thematic exchange sacrifice shatters White’s king cover.',
          'c4c3:r',
          'c3:r',
        ],
        '16...': ['…Qxa2 threatens …Qa1 mate.', 'a5a2 a2a1:r', 'a1:r'],
        '17.': ['White opens the h-file, but it is too slow.', 'h5g6'],
        '17...': [
          '…Qa1# — the king has no escape squares. The Dragon bishop and queen ruled the queenside.',
          'a2a1:r',
          'c1:r b2 b1',
        ],
      },
    ),
  },
};
